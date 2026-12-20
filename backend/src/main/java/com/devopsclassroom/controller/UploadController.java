package com.devopsclassroom.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping({"/api/uploads", "/uploads"})
public class UploadController {

    @Value("${upload.directory:./uploads/}")
    private String uploadDirectory;

    @PostMapping("/image")
    public ResponseEntity<Map<String, String>> uploadImage(@RequestParam("file") MultipartFile file) throws IOException {
        return processUpload(file);
    }

    @PostMapping("/file")
    public ResponseEntity<Map<String, String>> uploadFile(@RequestParam("file") MultipartFile file) throws IOException {
        return processUpload(file);
    }

    /** Entrega o arquivo salvo para o download/visualização no chat. */
    @GetMapping("/{fileName:.+}")
    public ResponseEntity<Resource> download(@PathVariable String fileName) throws MalformedURLException {
        Path base = storagePath();
        Path arquivo = base.resolve(fileName).normalize();
        if (!arquivo.startsWith(base) || !Files.exists(arquivo) || !Files.isRegularFile(arquivo)) {
            return ResponseEntity.notFound().build();
        }
        Resource resource = new UrlResource(arquivo.toUri());
        String mime = null;
        try {
            mime = Files.probeContentType(arquivo);
        } catch (IOException ignored) {
            // O browser ainda consegue baixar usando application/octet-stream.
        }
        MediaType mediaType = mime == null ? MediaType.APPLICATION_OCTET_STREAM
                : MediaType.parseMediaType(mime);
        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(arquivo.getFileName().toString()).build().toString())
                .body(resource);
    }

    private ResponseEntity<Map<String, String>> processUpload(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Arquivo vazio");
        }

        Path directory = storagePath();
        Files.createDirectories(directory);

        String originalName = file.getOriginalFilename();
        String safeOriginalName = originalName == null || originalName.isBlank()
                ? "arquivo" : Paths.get(originalName).getFileName().toString();
        String extension = "";
        int lastDot = safeOriginalName.lastIndexOf('.');
        if (lastDot > 0 && lastDot < safeOriginalName.length() - 1) {
            extension = safeOriginalName.substring(lastDot).toLowerCase();
        }
        String fileName = UUID.randomUUID() + extension;
        Path destination = directory.resolve(fileName).normalize();
        if (!destination.startsWith(directory)) {
            throw new IllegalStateException("Caminho de upload inválido");
        }
        Files.copy(file.getInputStream(), destination);

        Map<String, String> result = new LinkedHashMap<>();
        result.put("url", "/api/uploads/" + fileName);
        result.put("nomeArquivo", safeOriginalName);
        result.put("mimeType", file.getContentType() == null ? "application/octet-stream" : file.getContentType());
        result.put("size", String.valueOf(file.getSize()));
        return ResponseEntity.ok(result);
    }

    private Path storagePath() {
        return Paths.get(uploadDirectory).toAbsolutePath().normalize();
    }
}
