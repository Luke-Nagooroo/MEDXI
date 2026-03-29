import React, { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Navbar from "../components/common/Navbar";
import ConversationList from "../components/messages/ConversationList";
import MessageThread from "../components/messages/MessageThread";
import { messagesAPI, authAPI } from "../api";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

// Mirrors server-side Message.createConversationId
const createConversationId = (id1, id2) =>
  [id1.toString(), id2.toString()].sort().join("_");

const Messages = () => {
  const queryClient = useQueryClient();
  const { socket } = useSocket();
  const { user } = useAuth();
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [showDoctorsList, setShowDoctorsList] = useState(false);

  // Fetch conversations
  const { data: conversationsData } = useQuery({
    queryKey: ["conversations"],
    queryFn: async () => {
      const response = await messagesAPI.getConversations();
      return response.data.data;
    },
    refetchInterval: 30000,
  });

  // Fetch messages for selected conversation
  const { data: messagesData } = useQuery({
    queryKey: ["messages", selectedConversation?.participant?._id],
    queryFn: async () => {
      if (!selectedConversation) return [];
      const response = await messagesAPI.getMessages(
        selectedConversation.participant._id,
      );
      return response.data.data;
    },
    enabled: !!selectedConversation,
  });

  // Fetch available doctors
  const { data: doctorsData } = useQuery({
    queryKey: ["providers"],
    queryFn: async () => {
      const response = await authAPI.getProviders();
      return response.data.data;
    },
  });

  // Join/leave conversation rooms via socket
  useEffect(() => {
    if (!socket || !selectedConversation?.conversationId) return;
    socket.emit("join-conversation", selectedConversation.conversationId);
    return () => {
      socket.emit("leave-conversation", selectedConversation.conversationId);
    };
  }, [socket, selectedConversation?.conversationId]);

  // Listen for real-time messages
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (message) => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      if (selectedConversation?.participant?._id) {
        queryClient.invalidateQueries({
          queryKey: ["messages", selectedConversation.participant._id],
        });
      }
      queryClient.invalidateQueries({ queryKey: ["unreadCount"] });
    };

    const handleMessagesRead = () => {
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    };

    socket.on("new-message", handleNewMessage);
    socket.on("messages-read", handleMessagesRead);
    return () => {
      socket.off("new-message", handleNewMessage);
      socket.off("messages-read", handleMessagesRead);
    };
  }, [socket, selectedConversation, queryClient]);

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: (content) =>
      messagesAPI.send({
        recipientId: selectedConversation.participant._id,
        content,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["messages", selectedConversation?.participant?._id],
      });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
      // After first message sent, switch from doctors list to conversations view
      if (showDoctorsList) {
        setShowDoctorsList(false);
      }
    },
  });

  const handleSendMessage = useCallback(
    (content) => {
      if (selectedConversation) {
        sendMessageMutation.mutate(content);
      }
    },
    [selectedConversation, sendMessageMutation],
  );

  // Typing indicator handlers
  const handleTyping = useCallback(() => {
    if (!socket || !selectedConversation) return;
    socket.emit("typing", {
      conversationId: selectedConversation.conversationId,
      recipientId: selectedConversation.participant._id,
    });
  }, [socket, selectedConversation]);

  const handleStopTyping = useCallback(() => {
    if (!socket || !selectedConversation) return;
    socket.emit("stop-typing", {
      conversationId: selectedConversation.conversationId,
      recipientId: selectedConversation.participant._id,
    });
  }, [socket, selectedConversation]);

  const handleStartConversation = (doctor) => {
    const convId = user?._id
      ? createConversationId(user._id, doctor._id)
      : null;
    setSelectedConversation({
      conversationId: convId,
      participant: doctor,
    });
    // Don't hide doctors list yet — switch to conversations view only after
    // the first message is sent (handled in sendMessageMutation.onSuccess)
    queryClient.invalidateQueries({
      queryKey: ["messages", doctor._id],
    });
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-card border border-border rounded-lg shadow-md h-[calc(100vh-12rem)] flex overflow-hidden theme-surface">
          {/* Conversations Sidebar — hidden on mobile when a conversation is selected */}
          <div className={`w-full md:w-1/3 border-r border-border ${selectedConversation ? "hidden md:block" : ""} flex flex-col`}>
            <div className="p-4 border-b border-border">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-foreground flex-1">
                  {showDoctorsList ? "Doctors" : "Messages"}
                </h2>
                <Button
                  size="sm"
                  variant={showDoctorsList ? "default" : "outline"}
                  onClick={() => setShowDoctorsList(!showDoctorsList)}
                  className="gap-1"
                >
                  <Plus className="h-4 w-4" />
                  New
                </Button>
              </div>
            </div>
            {showDoctorsList ? (
              <div className="flex-1 overflow-y-auto">
                {doctorsData && doctorsData.length > 0 ? (
                  doctorsData.map((doctor) => (
                    <div
                      key={doctor._id}
                      onClick={() => handleStartConversation(doctor)}
                      className={`p-4 border-b border-border cursor-pointer hover:bg-secondary/30 transition-colors ${
                        selectedConversation?.participant?._id === doctor._id
                          ? "bg-primary/15"
                          : ""
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold flex-shrink-0">
                          {doctor.profile?.firstName?.[0]}
                          {doctor.profile?.lastName?.[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-semibold text-foreground truncate">
                            Dr. {doctor.profile?.firstName} {doctor.profile?.lastName}
                          </h3>
                          <p className="text-xs text-muted-foreground truncate">
                            {doctor.providerInfo?.specialization || "Healthcare Provider"}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground p-4 text-center">
                    No doctors available
                  </div>
                )}
              </div>
            ) : (
              <ConversationList
                conversations={conversationsData}
                selectedConversation={selectedConversation}
                onSelectConversation={setSelectedConversation}
              />
            )}
          </div>

          {/* Message Thread — hidden on mobile when no conversation is selected */}
          <div className={`flex-1 flex flex-col ${!selectedConversation ? "hidden md:flex" : ""}`}>
            {selectedConversation ? (
              <>
                {/* Thread Header */}
                <div className="p-4 border-b border-border bg-card">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <button
                        onClick={() => setSelectedConversation(null)}
                        className="mr-3 p-1 rounded-md hover:bg-muted md:hidden"
                        aria-label="Back to conversations"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                      </button>
                      <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-semibold mr-3">
                        {
                          selectedConversation.participant?.profile
                            ?.firstName?.[0]
                        }
                        {selectedConversation.participant?.profile?.lastName?.[0]}
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">
                          {selectedConversation.participant?.profile?.firstName}{" "}
                          {selectedConversation.participant?.profile?.lastName}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {selectedConversation.participant?.role === "provider"
                            ? selectedConversation.participant?.profile
                                ?.specialization || "Healthcare Provider"
                            : "Patient"}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedConversation(null)}
                      className="hidden md:flex"
                    >
                      ×
                    </Button>
                  </div>
                </div>

                {/* Messages */}
                <MessageThread
                  messages={messagesData}
                  onSendMessage={handleSendMessage}
                  onTyping={handleTyping}
                  onStopTyping={handleStopTyping}
                  conversationId={selectedConversation?.conversationId}
                />
              </>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <div className="text-center">
                  <div className="text-6xl mb-4">💬</div>
                  <p className="text-lg">
                    {showDoctorsList
                      ? "Select a doctor to start messaging"
                      : "Select a conversation or create a new one"}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Messages;
