package com.prodesign.cad.websocket;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.*;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
@Slf4j
public class EditorSyncController {

    @MessageMapping("/editor/{projectId}/sync")
    @SendTo("/topic/project/{projectId}")
    public EditorSyncMessage syncCanvas(
        @PathVariable String projectId,
        @Payload EditorSyncMessage message,
        SimpMessageHeaderAccessor headerAccessor
    ) {
        log.debug("Sync message received for project {}: {}", projectId, message.messageId());
        return message;
    }

    @MessageMapping("/editor/{projectId}/join")
    @SendTo("/topic/project/{projectId}/presence")
    public EditorSyncMessage.ClientPresence joinProject(
        @PathVariable String projectId,
        @Payload EditorSyncMessage.ClientPresence presence,
        SimpMessageHeaderAccessor headerAccessor
    ) {
        log.info("User {} joining project {}", presence.userName(), projectId);
        headerAccessor.getSessionAttributes().put("projectId", projectId);
        headerAccessor.getSessionAttributes().put("userId", presence.userId());
        return presence;
    }
}
