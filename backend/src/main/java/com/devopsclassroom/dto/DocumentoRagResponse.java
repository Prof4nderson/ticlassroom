package com.devopsclassroom.dto;

public record DocumentoRagResponse(
        String id,
        String fileName,
        Long aulaId,
        long chunkCount,
        String updatedAt,
        boolean legacy
) {}
