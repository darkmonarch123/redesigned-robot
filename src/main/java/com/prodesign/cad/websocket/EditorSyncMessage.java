package com.prodesign.cad.websocket;

import java.time.Instant;
import java.util.UUID;

public sealed interface EditorSyncMessage permits EditorSyncMessage.EntityUpdate,
                                                  EditorSyncMessage.LayerUpdate,
                                                  EditorSyncMessage.ViewportSync,
                                                  EditorSyncMessage.ClientPresence {

    String messageId();
    String projectId();
    String userId();
    Instant timestamp();

    record EntityUpdate(
        String messageId,
        String projectId,
        String userId,
        Instant timestamp,
        String entityType,
        String entityId,
        String operation,
        String entityData
    ) implements EditorSyncMessage {
        public static EntityUpdate create(String projectId, String userId, String entityType,
                                           String entityId, String operation, String entityData) {
            return new EntityUpdate(
                UUID.randomUUID().toString(),
                projectId, userId, Instant.now(),
                entityType, entityId, operation, entityData
            );
        }
    }

    record LayerUpdate(
        String messageId,
        String projectId,
        String userId,
        Instant timestamp,
        Long layerId,
        String field,
        Object value
    ) implements EditorSyncMessage {
        public static LayerUpdate create(String projectId, String userId, Long layerId,
                                           String field, Object value) {
            return new LayerUpdate(
                UUID.randomUUID().toString(),
                projectId, userId, Instant.now(),
                layerId, field, value
            );
        }
    }

    record ViewportSync(
        String messageId,
        String projectId,
        String userId,
        Instant timestamp,
        double zoom,
        double panX,
        double panY
    ) implements EditorSyncMessage {
        public static ViewportSync create(String projectId, String userId,
                                           double zoom, double panX, double panY) {
            return new ViewportSync(
                UUID.randomUUID().toString(),
                projectId, userId, Instant.now(),
                zoom, panX, panY
            );
        }
    }

    record ClientPresence(
        String messageId,
        String projectId,
        String userId,
        Instant timestamp,
        String userName,
        boolean active,
        String cursorX,
        String cursorY
    ) implements EditorSyncMessage {
        public static ClientPresence join(String projectId, String userId, String userName) {
            return new ClientPresence(
                UUID.randomUUID().toString(),
                projectId, userId, Instant.now(),
                userName, true, null, null
            );
        }

        public static ClientPresence leave(String projectId, String userId, String userName) {
            return new ClientPresence(
                UUID.randomUUID().toString(),
                projectId, userId, Instant.now(),
                userName, false, null, null
            );
        }
    }
}
