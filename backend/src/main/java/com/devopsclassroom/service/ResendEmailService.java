package com.devopsclassroom.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
public class ResendEmailService {
    private final JavaMailSender mailSender;

    @Value("${spring.mail.from:ticlassroom@professor-anderson.com}")
    private String fromEmail;

    @Value("${spring.mail.from-name:TI Classroom}")
    private String fromName;

    @Value("${app.public-url:http://localhost:5173}")
    private String publicUrl;

    public ResendEmailService(JavaMailSender mailSender) { this.mailSender = mailSender; }

    public void enviarPin(String destinatario, String nome, String assunto, String pin, String finalidade, long minutos) {
        enviarHtml(destinatario, assunto, "<p>Olá, " + escape(nome) + "!</p>"
                + "<p>Seu PIN para " + escape(finalidade) + " é:</p>"
                + "<p style='font-size:32px;font-weight:bold;letter-spacing:8px;color:#0891b2'>" + escape(pin) + "</p>"
                + "<p>Esse PIN expira em " + minutos + " minutos e só pode ser usado uma vez.</p>");
    }

    public void enviarAvaliacao(String destinatario, String nomeAluno, String titulo, Long avaliacaoId, Long aulaId) {
        String link = publicUrl + "/dashboard";
        enviarHtml(destinatario, "TI Classroom — nova avaliação disponível",
                "<p>Olá, " + escape(nomeAluno) + "!</p>"
                        + "<p>O professor disponibilizou a avaliação <strong>“" + escape(titulo) + "”</strong>.</p>"
                        + "<p>Acesse a sala da aula no TI Classroom para iniciar sua tentativa.</p>"
                        + "<p><a href='" + escape(link) + "'>Abrir o TI Classroom</a></p>");
    }

    private void enviarHtml(String destinatario, String assunto, String corpo) {
        if (destinatario == null || destinatario.isBlank()) {
            throw new IllegalArgumentException("O usuário precisa ter um e-mail cadastrado");
        }
        String html = "<div style='font-family:Arial,sans-serif;line-height:1.6;color:#172033'>"
                + "<h2>TI Classroom</h2>" + corpo
                + "<p>Se você não esperava esta mensagem, ignore este e-mail.</p></div>";
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
            helper.setFrom(fromEmail, fromName);
            helper.setTo(destinatario);
            helper.setSubject(assunto);
            helper.setText(html, true);
            mailSender.send(message);
        } catch (MessagingException | java.io.UnsupportedEncodingException exception) {
            throw new IllegalStateException("Não foi possível enviar o e-mail por SMTP", exception);
        }
    }

    private String escape(String value) {
        if (value == null) return "usuário";
        return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                .replace("\"", "&quot;").replace("'", "&#39;");
    }
}
