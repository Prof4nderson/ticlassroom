package com.devopsclassroom.config;

import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.repository.UsuarioRepository;
import com.devopsclassroom.service.AvaliacaoOnlineService;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Lazy;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import java.security.Principal;
import java.util.List;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final UsuarioRepository usuarioRepository;
    private final JwtConfig jwtConfig;
    private final AvaliacaoOnlineService avaliacaoOnlineService;

    public WebSocketConfig(UsuarioRepository usuarioRepository, JwtConfig jwtConfig,
                           @Lazy AvaliacaoOnlineService avaliacaoOnlineService) {
        this.usuarioRepository = usuarioRepository;
        this.jwtConfig = jwtConfig;
        this.avaliacaoOnlineService = avaliacaoOnlineService;
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns("*")
                .withSockJS();
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        config.enableSimpleBroker("/topic", "/queue");
        config.setApplicationDestinationPrefixes("/app");
        config.setUserDestinationPrefix("/user");
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);

                if (accessor != null && StompCommand.CONNECT.equals(accessor.getCommand())) {
                    String token = null;
                    String authHeader = accessor.getFirstNativeHeader("Authorization");
                    if (authHeader == null) authHeader = accessor.getFirstNativeHeader("authorization");
                    if (authHeader != null && authHeader.startsWith("Bearer ")) {
                        token = authHeader.substring(7);
                    } else {
                        var nativeHeaders = accessor.getNativeHeader("token");
                        if (nativeHeaders != null && !nativeHeaders.isEmpty()) token = nativeHeaders.get(0);
                        else if (accessor.getSessionAttributes() != null && accessor.getSessionAttributes().containsKey("token")) {
                            token = (String) accessor.getSessionAttributes().get("token");
                        }
                    }
                    if (token != null) {
                        try {
                            if (jwtConfig.validateToken(token)) {
                                String username = jwtConfig.getLoginFromToken(token);
                                usuarioRepository.findByLogin(username)
                                        .or(() -> usuarioRepository.findByEmail(username))
                                        .ifPresent(usuario -> {
                                            var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + usuario.getTipo().name()));
                                            UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                                                    usuario.getLogin(), null, authorities);
                                            accessor.setUser(auth);
                                        });
                            }
                        } catch (Exception e) {
                            System.err.println("Erro ao autenticar conexão WebSocket:");
                            e.printStackTrace();
                        }
                    }
                }

                if (accessor != null && StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
                    String destination = accessor.getDestination();
                    String prefix = "/topic/avaliacao/";
                    if (destination != null && destination.startsWith(prefix)) {
                        String rawAulaId = destination.substring(prefix.length());
                        if (rawAulaId.isBlank() || !rawAulaId.chars().allMatch(Character::isDigit)) {
                            throw new AccessDeniedException("Destino de avaliação inválido.");
                        }
                        Principal principal = accessor.getUser();
                        if (principal == null) throw new AccessDeniedException("Autenticação necessária para o tópico de avaliações.");
                        Usuario usuario = usuarioRepository.findByLogin(principal.getName())
                                .or(() -> usuarioRepository.findByEmail(principal.getName()))
                                .orElseThrow(() -> new AccessDeniedException("Usuário WebSocket não autorizado."));
                        try {
                            avaliacaoOnlineService.autorizarAssinaturaAvaliacao(Long.valueOf(rawAulaId), usuario);
                        } catch (RuntimeException e) {
                            throw new AccessDeniedException("Usuário sem acesso ao tópico desta avaliação.", e);
                        }
                    }
                }
                return message;
            }
        });
    }
}
