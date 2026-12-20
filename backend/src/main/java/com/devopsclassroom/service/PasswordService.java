package com.devopsclassroom.service;

import com.devopsclassroom.entity.EmailPin;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.repository.EmailPinRepository;
import com.devopsclassroom.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
public class PasswordService {
    private static final String ATIVACAO = "ATIVACAO";
    private static final String RECUPERACAO = "RECUPERACAO";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UsuarioRepository usuarioRepository;
    private final EmailPinRepository emailPinRepository;
    private final PasswordEncoder passwordEncoder;
    private final ResendEmailService emailService;

    @Value("${email-pin.ttl-minutes:15}")
    private long pinTtlMinutes;

    public PasswordService(UsuarioRepository usuarioRepository,
                           EmailPinRepository emailPinRepository,
                           PasswordEncoder passwordEncoder,
                           ResendEmailService emailService) {
        this.usuarioRepository = usuarioRepository;
        this.emailPinRepository = emailPinRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
    }

    @Transactional
    public void trocarSenha(Long usuarioId, String senhaAtual, String novaSenha) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new IllegalArgumentException("Usuário não encontrado"));
        if (!passwordEncoder.matches(senhaAtual, usuario.getSenha())) {
            throw new IllegalArgumentException("A senha atual está incorreta");
        }
        if (passwordEncoder.matches(novaSenha, usuario.getSenha())) {
            throw new IllegalArgumentException("A nova senha deve ser diferente da senha atual");
        }
        usuario.setSenha(passwordEncoder.encode(novaSenha));
        usuarioRepository.save(usuario);
        emailPinRepository.deleteByUsuarioIdAndTipo(usuarioId, RECUPERACAO);
    }

    @Transactional
    public void emitirAtivacao(Usuario usuario) {
        emitirPin(usuario, ATIVACAO, "TI Classroom — ative sua conta", "ativar sua conta");
    }

    @Transactional
    public void reemitirAtivacao(String identificador) {
        Usuario usuario = resolver(identificador);
        if (usuario != null && !usuario.isAtivo()) emitirAtivacao(usuario);
    }

    @Transactional
    public void ativarConta(String identificador, String pin) {
        Usuario usuario = resolver(identificador);
        EmailPin codigo = validarPin(usuario, ATIVACAO, pin);
        usuario.setAtivo(true);
        usuarioRepository.save(usuario);
        codigo.setUsado(true);
        emailPinRepository.save(codigo);
        emailPinRepository.deleteByUsuarioIdAndTipo(usuario.getId(), ATIVACAO);
    }

    @Transactional
    public void solicitarRecuperacao(String identificador) {
        Usuario usuario = resolver(identificador);
        // Mantém resposta pública indistinguível para não revelar contas existentes.
        if (usuario == null || usuario.getEmail() == null || usuario.getEmail().isBlank()) return;
        emitirPin(usuario, RECUPERACAO, "TI Classroom — PIN para recuperar sua senha", "recuperar sua senha");
    }

    @Transactional
    public void redefinirSenha(String identificador, String pin, String novaSenha) {
        Usuario usuario = resolver(identificador);
        EmailPin codigo = validarPin(usuario, RECUPERACAO, pin);
        usuario.setSenha(passwordEncoder.encode(novaSenha));
        usuarioRepository.save(usuario);
        codigo.setUsado(true);
        emailPinRepository.save(codigo);
        emailPinRepository.deleteByUsuarioIdAndTipo(usuario.getId(), RECUPERACAO);
    }

    private void emitirPin(Usuario usuario, String tipo, String assunto, String finalidade) {
        if (usuario.getEmail() == null || usuario.getEmail().isBlank()) {
            throw new IllegalArgumentException("O usuário precisa ter um e-mail cadastrado");
        }
        emailPinRepository.deleteByUsuarioIdAndTipo(usuario.getId(), tipo);
        String pin = String.format("%06d", RANDOM.nextInt(1_000_000));
        EmailPin codigo = new EmailPin();
        codigo.setUsuario(usuario);
        codigo.setCodigoHash(hash(pin));
        codigo.setTipo(tipo);
        codigo.setExpiraEm(LocalDateTime.now().plusMinutes(pinTtlMinutes));
        codigo.setUsado(false);
        emailPinRepository.save(codigo);
        emailService.enviarPin(usuario.getEmail(), usuario.getNome(), assunto, pin, finalidade, pinTtlMinutes);
    }

    private EmailPin validarPin(Usuario usuario, String tipo, String pin) {
        if (usuario == null || pin == null || !pin.matches("\\d{6}")) {
            throw new IllegalArgumentException("PIN inválido ou expirado");
        }
        return emailPinRepository.findByUsuarioIdAndTipoAndCodigoHashAndUsadoFalseAndExpiraEmAfter(
                        usuario.getId(), tipo, hash(pin.trim()), LocalDateTime.now())
                .orElseThrow(() -> new IllegalArgumentException("PIN inválido ou expirado"));
    }

    private Usuario resolver(String identificador) {
        if (identificador == null || identificador.isBlank()) return null;
        String valor = identificador.trim();
        return usuarioRepository.findByLogin(valor)
                .or(() -> usuarioRepository.findByEmail(valor))
                .orElse(null);
    }

    private String hash(String valor) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(valor.getBytes(StandardCharsets.UTF_8));
            StringBuilder result = new StringBuilder(64);
            for (byte value : digest) result.append(String.format("%02x", value));
            return result.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível", e);
        }
    }
}
