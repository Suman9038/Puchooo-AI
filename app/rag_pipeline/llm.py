from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_huggingface import HuggingFaceEndpoint,HuggingFacePipeline
from langchain_openrouter import ChatOpenRouter
from langchain_groq import ChatGroq
from langchain_ollama import ChatOllama
from langchain_core.callbacks import BaseCallbackHandler
from app.core.config import settings
from app.core.logger import logger
from dotenv import load_dotenv
from functools import lru_cache
import os
load_dotenv()

class LLMModels:
    @staticmethod
    @lru_cache(maxsize=1)
    def get_google_llm():
        google_api_key = settings.GOOGLE_API_KEY or os.getenv("GOOGLE_API_KEY")
        if not google_api_key:
            return None
        gemini_model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
        return ChatGoogleGenerativeAI(
            model=gemini_model,
            verbose=False,
            temperature=0.7,
            google_api_key=google_api_key
        )

    @staticmethod
    @lru_cache(maxsize=1)
    def get_hf_llm():
        return HuggingFaceEndpoint(
            repo_id="Qwen/Qwen2.5-1.5B-Instruct",
            task="text-generation",
            verbose=False,
            temperature=0.7,
            huggingfacehub_api_token=settings.HUGGINGFACEHUB_ACCESS_TOKEN
        )

    @staticmethod
    @lru_cache(maxsize=1)
    def get_hf_local_llm():
        return HuggingFacePipeline.from_model_id(
            model_id="Qwen/Qwen2.5-0.5B-Instruct",
            task="text-generation",
            pipeline_kwargs=dict(
                temperature=0.5,
                max_new_tokens=100,
            )
        )

    @staticmethod
    @lru_cache(maxsize=1)
    def get_openrouter_llm():
        openrouter_api_key = settings.OPENROUTER_API_KEY or os.getenv("OPENROUTER_API_KEY")
        if not openrouter_api_key:
            return None
        openrouter_model = os.getenv("OPENROUTER_MODEL", "meta-llama/llama-3.3-70b-instruct:free")
        return ChatOpenRouter(
            model=openrouter_model,
            verbose=False,
            temperature=0.7,
            openrouter_api_key=openrouter_api_key
        )

    @staticmethod
    @lru_cache(maxsize=1)
    def get_groq_llm():
        if not settings.GROQ_API_KEY:
            return None
        groq_model = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
        return ChatGroq(
            model=groq_model,
            verbose=False,
            temperature=0.3,
            groq_api_key=settings.GROQ_API_KEY
        )

    @staticmethod
    @lru_cache(maxsize=1)
    def get_ollama_model():
        ollama_base_url = os.getenv("OLLAMA_BASE_URL") or os.getenv("OLLAMA_HOST") or "http://localhost:11434"
        ollama_model = os.getenv("OLLAMA_MODEL", "hf.co/unsloth/Qwen3.5-4B-GGUF:Q4_K_M")

        # Fast probe to check if Ollama server is actually running on host before adding to chain (prevents hanging)
        try:
            import urllib.request
            req = urllib.request.Request(f"{ollama_base_url.rstrip('/')}/api/tags", headers={"User-Agent": "PuchoooAI"})
            with urllib.request.urlopen(req, timeout=1.0) as resp:
                if resp.status != 200:
                    return None
        except Exception:
            return None

        return ChatOllama(
            base_url=ollama_base_url,
            model=ollama_model,
            temperature=0.7,
            verbose=False
        )

    @staticmethod
    def get_model_by_name(provider: str):
        p = provider.strip().lower()
        if p == "groq":
            return LLMModels.get_groq_llm()
        elif p in ("gemini", "google"):
            return LLMModels.get_google_llm()
        elif p == "openrouter":
            return LLMModels.get_openrouter_llm()
        elif p in ("ollama", "local"):
            return LLMModels.get_ollama_model()
        return None

    @staticmethod
    @lru_cache(maxsize=1)
    def get_fallback_router_llm():
        """
        Dynamic LLM Fallback Router:
        - VPS / Production Mode: Groq -> Gemini -> OpenRouter
        - Local Development Mode: Groq -> Gemini -> OpenRouter -> Ollama
        - Custom Chain: Configurable via LLM_FALLBACK_CHAIN env var
        """
        app_env = os.getenv("APP_ENV", os.getenv("ENVIRONMENT", "development")).strip().lower()
        custom_chain = os.getenv("LLM_FALLBACK_CHAIN")

        if custom_chain:
            providers = [p.strip().lower() for p in custom_chain.split(",") if p.strip()]
        elif app_env in ("production", "prod", "vps"):
            # VPS / Cloud: Groq -> Gemini -> OpenRouter (no Ollama on VPS)
            providers = ["groq", "gemini", "openrouter"]
        else:
            # Local Dev: Groq -> Gemini -> OpenRouter -> Ollama (last fallback)
            providers = ["groq", "gemini", "openrouter", "ollama"]

        # If PRIMARY_LLM is explicitly specified and in providers, ensure it is first
        primary_choice = os.getenv("PRIMARY_LLM")
        if primary_choice and primary_choice.lower() in providers:
            p_clean = primary_choice.lower()
            providers.remove(p_clean)
            providers.insert(0, p_clean)

        # Resolve available models (skipping unconfigured/missing keys)
        configured_models = []
        for name in providers:
            try:
                model_inst = LLMModels.get_model_by_name(name)
                if model_inst is not None:
                    configured_models.append((name, model_inst))
            except Exception as exc:
                logger.warning(f"Note: LLM provider '{name}' could not be initialized ({exc})")

        if not configured_models:
            raise ValueError(
                "No LLM models could be initialized. Please check your API keys (GROQ_API_KEY, GOOGLE_API_KEY, OPENROUTER_API_KEY) or local Ollama."
            )

        primary_name, primary_model = configured_models[0]
        fallback_models = [m for _, m in configured_models[1:]]

        chain_str = " -> ".join([name.capitalize() for name, _ in configured_models])
        logger.info(f"Active LLM Fallback Router ({app_env} mode): {chain_str}")

        if fallback_models:
            return primary_model.with_fallbacks(fallback_models)
        return primary_model

    @staticmethod
    def get_model_name():
        custom_chain = os.getenv("LLM_FALLBACK_CHAIN")
        primary = os.getenv("PRIMARY_LLM")
        if not primary and custom_chain:
            primary = custom_chain.split(",")[0].strip().lower()
        if not primary:
            primary = "groq"
        primary = primary.strip().lower()

        if primary == "groq":
            groq_m = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
            clean_name = groq_m.split("/")[-1].upper() if "/" in groq_m else groq_m
            return f"Groq ({clean_name})"
        elif primary in ("gemini", "google"):
            return "Google (Gemini 2.5 Flash)"
        elif primary == "openrouter":
            return "OpenRouter"
        elif primary in ("ollama", "local"):
            ollama_m = os.getenv("OLLAMA_MODEL", "hf.co/unsloth/Qwen3.5-4B-GGUF:Q4_K_M")
            clean_name = ollama_m.split("/")[-1].replace(":Q4_K_M", "").replace(":latest", "")
            return f"Local Ollama ({clean_name})"
        return "Groq (GPT-OSS-120B)"


class DynamicModelTracker(BaseCallbackHandler):
    """
    Dynamically tracks which model actually responds,
    even when fallback models are triggered during runtime.
    """
    def __init__(self):
        super().__init__()
        self.active_model = LLMModels.get_model_name()

    def _update_from_model(self, serialized, **kwargs):
        name = serialized.get("name") or serialized.get("id", ["unknown"])[-1]
        inv = kwargs.get("invocation_params", {})
        ser_kwargs = serialized.get("kwargs", {}) if isinstance(serialized, dict) else {}
        model_id = (
            inv.get("model")
            or inv.get("model_name")
            or ser_kwargs.get("model_name")
            or ser_kwargs.get("model")
            or name
        )

        name_str = str(name).lower()
        mid_str = str(model_id).lower()

        if "ollama" in name_str or "ollama" in mid_str:
            clean_name = str(model_id).split("/")[-1].replace(":latest", "")
            self.active_model = f"Local Ollama ({clean_name})"
        elif "groq" in name_str or "groq" in mid_str:
            clean_name = str(model_id).split("/")[-1].upper() if "/" in str(model_id) else str(model_id)
            self.active_model = f"Groq ({clean_name})"
        elif "google" in name_str or "gemini" in name_str or "gemini" in mid_str:
            self.active_model = "Google (Gemini 2.5 Flash)"
        elif "openrouter" in name_str or "openrouter" in mid_str:
            clean_name = str(model_id).split("/")[-1].upper() if "/" in str(model_id) else "OpenRouter"
            self.active_model = f"OpenRouter ({clean_name})"
        else:
            self.active_model = str(model_id)

    def on_llm_start(self, serialized, prompts, **kwargs):
        self._update_from_model(serialized, **kwargs)

    def on_chat_model_start(self, serialized, messages, **kwargs):
        self._update_from_model(serialized, **kwargs)