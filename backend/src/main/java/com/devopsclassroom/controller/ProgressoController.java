package com.devopsclassroom.controller;

import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.entity.UsuarioProgresso;
import com.devopsclassroom.repository.UsuarioProgressoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.core.Authentication;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/progresso")
public class ProgressoController {
    private final UsuarioProgressoRepository progressoRepository;

    public ProgressoController(UsuarioProgressoRepository progressoRepository) {
        this.progressoRepository = progressoRepository;
    }

    private Usuario usuario(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof Usuario value)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Não autenticado");
        }
        return value;
    }

    private UsuarioProgresso obter(Usuario usuario) {
        return progressoRepository.findByUsuarioId(usuario.getId()).orElseGet(() -> {
            UsuarioProgresso novo = new UsuarioProgresso();
            novo.setUsuario(usuario);
            return progressoRepository.save(novo);
        });
    }

    @GetMapping("/meu")
    public Map<String, Object> meu(Authentication auth) {
        return mapear(obter(usuario(auth)));
    }

    @PutMapping("/meu")
    public Map<String, Object> salvar(@RequestBody Map<String, Object> body, Authentication auth) {
        UsuarioProgresso progresso = obter(usuario(auth));
        if (body.containsKey("trainerPontuacao")) {
            try {
                int recebida = Integer.parseInt(String.valueOf(body.get("trainerPontuacao")));
                // Nunca regredir: um cliente com estado ainda não carregado
                // (0) não pode apagar pontos já ganhos nas trilhas/Trainer.
                progresso.setTrainerPontuacao(Math.max(progresso.getTrainerPontuacao(), recebida));
            }
            catch (NumberFormatException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pontuação inválida"); }
        }
        if (body.containsKey("trilhaConcluidasJson")) progresso.setTrilhaConcluidasJson(String.valueOf(body.get("trilhaConcluidasJson")));
        if (body.containsKey("trilhaChecklistJson")) progresso.setTrilhaChecklistJson(String.valueOf(body.get("trilhaChecklistJson")));
        return mapear(progressoRepository.save(progresso));
    }

    private Map<String, Object> mapear(UsuarioProgresso progresso) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("trainerPontuacao", progresso.getTrainerPontuacao());
        result.put("trilhaConcluidasJson", progresso.getTrilhaConcluidasJson());
        result.put("trilhaChecklistJson", progresso.getTrilhaChecklistJson());
        result.put("atualizadoEm", progresso.getAtualizadoEm());
        return result;
    }
}
