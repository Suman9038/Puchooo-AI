import { create } from "zustand";
import api from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

export const useChatStore = create((set, get) => ({
  conversations: [],
  myVideos: [],
  activeConversation: null,
  isLoading: false,
  isAsking: false,
  isFetchingVideos: false,
  isFetchingConversations: false,
  error: null,

  fetchMyVideos: async () => {
    if (get().isFetchingVideos) return;
    set({ isFetchingVideos: true });
    try {
      const response = await api.get("/chat/videos");
      const current = get().myVideos;
      const isSame = Array.isArray(current) && current.length === response.data.length &&
        current.every((v, i) => v.id === response.data[i]?.id && v.status === response.data[i]?.status);

      set({ 
        myVideos: isSame ? current : response.data, 
        isFetchingVideos: false 
      });
    } catch (err) {
      console.error("Failed to fetch videos", err);
      set({ isFetchingVideos: false });
    }
  },

  fetchConversations: async (videoId = null, page = 1, limit = 20) => {
    if (get().isFetchingConversations) return;
    set({ isFetchingConversations: true });
    try {
      const params = new URLSearchParams();
      if (videoId) params.append("video_id", videoId);
      params.append("page", page);
      params.append("limit", limit);
      const url = `/chat/conversations?${params.toString()}`;
      const response = await api.get(url);
      const current = get().conversations;
      const isSame = !videoId && page === 1 && Array.isArray(current) && current.length === response.data.length &&
        current.every((c, i) => c.id === response.data[i]?.id && c.title === response.data[i]?.title);

      set({ 
        conversations: isSame ? current : response.data, 
        isFetchingConversations: false 
      });
    } catch (err) {
      console.error("Failed to fetch conversations", err);
      set({ isFetchingConversations: false });
    }
  },

  createConversation: async (youtube_url) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post("/chat/conversations", { youtube_url });
      set({ isLoading: false });
      return response.data;
    } catch (err) {
      set({ 
        error: err.response?.data?.detail || "Failed to create conversation",
        isLoading: false 
      });
      throw err;
    }
  },

  loadConversation: async (id) => {
    set({ isLoading: true, activeConversation: null, error: null });
    try {
      let convs = get().conversations;
      
      // If empty, or if we just want to be sure, we can fetch. But let's try local first.
      if (!convs || convs.length === 0) {
        const res = await api.get("/chat/conversations");
        convs = res.data;
        set({ conversations: convs });
      }
      
      let conv = convs.find(c => c.id === id);
      
      // If still not found, our local state might be stale (e.g. just created a new one)
      if (!conv) {
        const res = await api.get("/chat/conversations");
        convs = res.data;
        set({ conversations: convs });
        conv = convs.find(c => c.id === id);
      }

      if (!conv) {
        set({ error: "Conversation not found", isLoading: false });
        return;
      }
      
      // If video status is not READY, refresh it immediately from server to avoid stale cached state
      if (conv.video?.id && conv.video.status !== "READY") {
        try {
          const statusRes = await api.get(`/videos/${conv.video.id}/status`);
          if (statusRes.data?.status) {
            conv = {
              ...conv,
              video: { ...conv.video, status: statusRes.data.status }
            };
          }
        } catch (statusErr) {
          console.warn("Could not refresh video status on conversation select", statusErr);
        }
      }

      const messagesRes = await api.get(`/chat/conversations/${id}/messages`);
      const rawMessages = Array.isArray(messagesRes.data) ? messagesRes.data : [];
      const sortedMessages = [...rawMessages].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      set({ activeConversation: { ...conv, messages: sortedMessages }, isLoading: false });
    } catch (err) {
      set({ error: "Failed to load chat", isLoading: false });
    }
  },

  reprocessVideo: async (videoId, conversationId) => {
    try {
      const res = await api.post(`/videos/${videoId}/reprocess`);
      const newStatus = res.data?.status || "PENDING";
      set((state) => ({
        activeConversation: state.activeConversation?.id === conversationId ? {
          ...state.activeConversation,
          video: {
            ...state.activeConversation.video,
            status: newStatus
          }
        } : state.activeConversation,
        conversations: state.conversations.map(c =>
          c.video?.id === videoId ? { ...c, video: { ...c.video, status: newStatus } } : c
        )
      }));
      return res.data;
    } catch (err) {
      console.error("Failed to reprocess video:", err);
      throw err;
    }
  },

  pollConversationStatus: async (videoId, conversationId) => {
    try {
      const res = await api.get(`/videos/${videoId}/status`);
      const { status } = res.data;
      
      set((state) => {
        if (state.activeConversation?.id === conversationId && state.activeConversation.video.status !== status) {
           return {
             activeConversation: {
               ...state.activeConversation,
               video: {
                 ...state.activeConversation.video,
                 status: status
               }
             },
             conversations: state.conversations.map(c => 
               c.video?.id === videoId 
                 ? { ...c, video: { ...c.video, status: status } } 
                 : c
             )
           };
        }
        return state;
      });
    } catch (err) {
      console.error("Failed to poll video status", err);
    }
  },

  sendMessage: async (conversationId, question) => {
    const currentActive = get().activeConversation;
    if (!currentActive) return;

    // Optimistic UI update
    const userMessage = { role: "user", content: question, id: Date.now() };
    const aiMessageId = Date.now() + 1;
    const initialAiMessage = { role: "assistant", content: "", id: aiMessageId };

    const updatedTitle = currentActive.title || question.substring(0, 80).trim();
    
    set((state) => ({ 
      isAsking: true, 
      activeConversation: {
        ...currentActive,
        title: updatedTitle,
        messages: [...(currentActive.messages || []), userMessage, initialAiMessage]
      },
      conversations: state.conversations.map(c => 
        c.id === conversationId ? { ...c, title: updatedTitle } : c
      )
    }));

    try {

      let token = useAuthStore.getState().accessToken;

      let response = await fetch(`${api.defaults.baseURL}/chat/conversations/${conversationId}/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ question })
      });

      // If access token expired, attempt automatic refresh using refresh token and retry
      if (response.status === 401) {
        const refreshToken = useAuthStore.getState().refreshToken;
        if (refreshToken) {
          try {
            const refreshRes = await api.get("/auth/refresh_token", {
              headers: { Authorization: `Bearer ${refreshToken}` }
            });
            token = refreshRes.data.access_token;
            useAuthStore.getState().setAccessToken(token);

            response = await fetch(`${api.defaults.baseURL}/chat/conversations/${conversationId}/stream`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
              },
              body: JSON.stringify({ question })
            });
          } catch (refErr) {
            useAuthStore.getState().logout();
            throw new Error("Session expired. Please log in again.");
          }
        }
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let done = false;
      let buffer = "";
      let accumulatedAnswer = "";
      let modelReceived = null;

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          
          // Keep the last partial line in the buffer
          buffer = lines.pop() || "";
          
          for (const line of lines) {
            if (line.trim().startsWith('data: ')) {
              const dataStr = line.substring(line.indexOf('data: ') + 6).trim();
              if (!dataStr) continue;
              
              try {
                const data = JSON.parse(dataStr);
                
                if (data.model) {
                  modelReceived = data.model;
                  set((state) => {
                    if (!state.activeConversation) return state;
                    const msgs = state.activeConversation.messages;
                    const newMsgs = msgs.map(msg => 
                      msg.id === aiMessageId ? { ...msg, model: data.model } : msg
                    );
                    return {
                      activeConversation: {
                        ...state.activeConversation,
                        messages: newMsgs
                      }
                    };
                  });
                }
                
                if (data.error) {
                  console.error("Stream error:", data.error);
                  set((state) => {
                    if (!state.activeConversation) return state;
                    const msgs = state.activeConversation.messages;
                    const newMsgs = msgs.map(msg => 
                      msg.id === aiMessageId 
                        ? { ...msg, content: accumulatedAnswer || "Unable to generate response. Please check video status and try again." } 
                        : msg
                    );
                    return {
                      activeConversation: {
                        ...state.activeConversation,
                        messages: newMsgs
                      }
                    };
                  });
                  break;
                }
                
                if (data.done) {
                  done = true;
                  break;
                }
                
                if (data.token) {
                  accumulatedAnswer += data.token;
                  set((state) => {
                    if (!state.activeConversation) return state;
                    const msgs = state.activeConversation.messages;
                    const newMsgs = msgs.map(msg => 
                      msg.id === aiMessageId ? { ...msg, content: accumulatedAnswer, model: modelReceived || msg.model } : msg
                    );
                    return {
                      activeConversation: {
                        ...state.activeConversation,
                        messages: newMsgs
                      }
                    };
                  });
                }
              } catch (e) {
                console.error("Error parsing stream data", e, dataStr);
              }
            }
          }
        }
      }
      
      // Ensure final state retains the full response
      if (accumulatedAnswer) {
        set((state) => {
          if (!state.activeConversation) return state;
          const msgs = state.activeConversation.messages;
          const newMsgs = msgs.map(msg => 
            msg.id === aiMessageId ? { ...msg, content: accumulatedAnswer, model: modelReceived || msg.model } : msg
          );
          return {
            activeConversation: {
              ...state.activeConversation,
              messages: newMsgs
            }
          };
        });
      }
      
      set({ isAsking: false });
    } catch (err) {
      console.error("Failed to stream message", err);
      set((state) => {
        if (!state.activeConversation) return { error: "Failed to send message", isAsking: false };
        const msgs = state.activeConversation.messages || [];
        const newMsgs = msgs.map(msg =>
          msg.id === aiMessageId && !msg.content
            ? { ...msg, content: "Response interrupted. Please ask again." }
            : msg
        );
        return {
          activeConversation: {
            ...state.activeConversation,
            messages: newMsgs
          },
          error: "Failed to send message",
          isAsking: false
        };
      });
    }
  },

  deleteConversation: async (id) => {
    try {
      await api.delete(`/chat/conversations/${id}`);
      set((state) => ({
        conversations: state.conversations.filter((c) => c.id !== id),
        activeConversation: state.activeConversation?.id === id ? null : state.activeConversation
      }));
    } catch (err) {
      console.error("Failed to delete conversation", err);
      throw err;
    }
  }
}));
