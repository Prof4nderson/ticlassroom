package com.devopsclassroom.service;

import com.devopsclassroom.entity.ArquivoUsuario;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.repository.ArquivoUsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.FileSystemException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermission;
import java.util.EnumSet;
import java.util.List;
import java.util.UUID;

@Service
public class ArquivoUsuarioService {
    public static final long TAMANHO_MAXIMO_BYTES = 50L * 1024 * 1024;

    private final ArquivoUsuarioRepository arquivos;
    private final Path diretorioConfigurado;

    public ArquivoUsuarioService(
            ArquivoUsuarioRepository arquivos,
            @Value("${files.storage-directory:./user-files}") String diretorio) {
        this.arquivos = arquivos;
        this.diretorioConfigurado = Path.of(diretorio).toAbsolutePath().normalize();
    }

    @Transactional(readOnly = true)
    public List<ArquivoUsuario> listar(Usuario usuario) {
        return arquivos.findAllByUsuario_IdOrderByCriadoEmDesc(usuario.getId());
    }

    @Transactional
    public ArquivoUsuario armazenar(Usuario usuario, MultipartFile arquivo) {
        if (arquivo == null || arquivo.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecione um arquivo não vazio para enviar.");
        }
        if (arquivo.getSize() > TAMANHO_MAXIMO_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                    "O arquivo excede o limite de 50 MB.");
        }

        Path destino = null;
        try {
            Path diretorio = obterDiretorioPrivado();
            String nomeArmazenado = UUID.randomUUID() + ".bin";
            destino = caminhoSeguro(diretorio, nomeArmazenado);
            try (InputStream conteudo = arquivo.getInputStream()) {
                Files.copy(conteudo, destino);
            }
            definirPermissaoArquivoPrivado(destino);

            ArquivoUsuario registro = new ArquivoUsuario();
            registro.setUsuario(usuario);
            registro.setNomeOriginal(sanitizarNome(arquivo.getOriginalFilename()));
            registro.setNomeArmazenado(nomeArmazenado);
            registro.setTamanhoBytes(arquivo.getSize());
            try {
                return arquivos.save(registro);
            } catch (RuntimeException e) {
                Files.deleteIfExists(destino);
                throw e;
            }
        } catch (ResponseStatusException e) {
            throw e;
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Não foi possível armazenar o arquivo.", e);
        }
    }

    @Transactional(readOnly = true)
    public ArquivoUsuario obterDoUsuario(Long id, Usuario usuario) {
        return arquivos.findByIdAndUsuario_Id(id, usuario.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Arquivo não encontrado."));
    }

    @Transactional(readOnly = true)
    public Path caminhoParaDownload(ArquivoUsuario arquivo) {
        Path caminho = caminhoSeguro(obterDiretorioPrivado(), arquivo.getNomeArmazenado());
        if (Files.isSymbolicLink(caminho) || !Files.isRegularFile(caminho)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Arquivo não encontrado no armazenamento.");
        }
        return caminho;
    }

    @Transactional
    public void excluir(Long id, Usuario usuario) {
        ArquivoUsuario arquivo = obterDoUsuario(id, usuario);
        Path caminho = caminhoSeguro(obterDiretorioPrivado(), arquivo.getNomeArmazenado());
        try {
            if (Files.isSymbolicLink(caminho)) {
                throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                        "O caminho do arquivo não é válido.");
            }
            Files.deleteIfExists(caminho);
            arquivos.delete(arquivo);
        } catch (ResponseStatusException e) {
            throw e;
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Não foi possível excluir o arquivo.", e);
        }
    }

    private Path obterDiretorioPrivado() {
        try {
            Files.createDirectories(diretorioConfigurado);
            Path real = diretorioConfigurado.toRealPath();
            definirPermissaoDiretorioPrivado(real);
            return real;
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Não foi possível acessar o diretório privado de arquivos.", e);
        }
    }

    private static Path caminhoSeguro(Path diretorio, String nomeArmazenado) {
        if (nomeArmazenado == null || nomeArmazenado.isBlank()
                || nomeArmazenado.contains("/") || nomeArmazenado.contains("\\")) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "O caminho do arquivo não é válido.");
        }
        Path caminho = diretorio.resolve(nomeArmazenado).normalize();
        if (!caminho.getParent().equals(diretorio)) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "O caminho do arquivo não é válido.");
        }
        return caminho;
    }

    private static String sanitizarNome(String nome) {
        String seguro = nome == null ? "" : nome.replace('\\', '/');
        int separador = seguro.lastIndexOf('/');
        if (separador >= 0) seguro = seguro.substring(separador + 1);
        seguro = seguro.replaceAll("[\\p{Cntrl}]", "").trim();
        if (seguro.isBlank() || seguro.equals(".") || seguro.equals("..")) seguro = "arquivo";
        int limite = seguro.offsetByCodePoints(0, Math.min(255, seguro.codePointCount(0, seguro.length())));
        return seguro.substring(0, limite);
    }

    private static void definirPermissaoDiretorioPrivado(Path diretorio) {
        try {
            Files.setPosixFilePermissions(diretorio, EnumSet.of(
                    PosixFilePermission.OWNER_READ,
                    PosixFilePermission.OWNER_WRITE,
                    PosixFilePermission.OWNER_EXECUTE));
        } catch (UnsupportedOperationException | FileSystemException ignored) {
            // Sistemas sem permissões POSIX continuam usando o diretório fora da área pública da aplicação.
        } catch (IOException ignored) {
            // A política de permissões do sistema operacional pode impedir alteração após a criação.
        }
    }

    private static void definirPermissaoArquivoPrivado(Path arquivo) {
        try {
            Files.setPosixFilePermissions(arquivo, EnumSet.of(
                    PosixFilePermission.OWNER_READ,
                    PosixFilePermission.OWNER_WRITE));
        } catch (UnsupportedOperationException | FileSystemException ignored) {
            // A proteção essencial também é não publicar este diretório via HTTP.
        } catch (IOException ignored) {
            // Mantém as permissões padrão do sistema se chmod não estiver disponível.
        }
    }
}
