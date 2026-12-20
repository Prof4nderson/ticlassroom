package com.devopsclassroom.dto;

import java.util.Map;

public class ScreenShareSignalRequest {
    private String type;
    private Long targetUserId;
    private Map<String, Object> payload;

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public Long getTargetUserId() { return targetUserId; }
    public void setTargetUserId(Long targetUserId) { this.targetUserId = targetUserId; }
    public Map<String, Object> getPayload() { return payload; }
    public void setPayload(Map<String, Object> payload) { this.payload = payload; }
}
