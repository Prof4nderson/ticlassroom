package com.devopsclassroom.service;

import com.devopsclassroom.config.JwtConfig;
import com.devopsclassroom.dto.*;
import com.devopsclassroom.entity.Usuario;
import com.devopsclassroom.entity.TipoUsuario;
import com.devopsclassroom.entity.Curso;
import com.devopsclassroom.entity.Instituicao;
import com.devopsclassroom.entity.Matricula;
import com.devopsclassroom.entity.StatusMatricula;
import com.devopsclassroom.entity.Turma;
import com.devopsclassroom.repository.CursoRepository;
import com.devopsclassroom.repository.InstituicaoRepository;
import com.devopsclassroom.repository.MatriculaRepository;
import com.devopsclassroom.repository.TurmaRepository;
import com.devopsclassroom.repository.UsuarioRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtConfig jwtConfig;
    private final InstituicaoRepository instituicaoRepository;
    private final CursoRepository cursoRepository;
    private final TurmaRepository turmaRepository;
    private final MatriculaRepository matriculaRepository;
    private final PasswordService passwordService;

    public UsuarioService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder, JwtConfig jwtConfig,
                          InstituicaoRepository instituicaoRepository, CursoRepository cursoRepository,
                          TurmaRepository turmaRepository, MatriculaRepository matriculaRepository,
                          PasswordService passwordService) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtConfig = jwtConfig;
        this.instituicaoRepository = instituicaoRepository;
        this.cursoRepository = cursoRepository;
        this.turmaRepository = turmaRepository;
        this.matriculaRepository = matriculaRepository;
        this.passwordService = passwordService;
    }

    @Transactional
    public AuthResponse autenticar(AuthRequest request) {
        Optional<Usuario> usuarioOpt = usuarioRepository.findByLogin(request.getLogin());
        if (usuarioOpt.isEmpty()) {
            throw new RuntimeException("Usuário não encontrado");
        }
        Usuario usuario = usuarioOpt.get();
        if (!usuario.isAtivo()) {
            throw new RuntimeException("Conta ainda não ativada. Confirme o PIN enviado para seu e-mail.");
        }
        if (!passwordEncoder.matches(request.getSenha(), usuario.getSenha())) {
            throw new RuntimeException("Senha incorreta");
        }
        String token = jwtConfig.generateToken(usuario.getLogin(), usuario.getId(), usuario.getTipo().name());
        return new AuthResponse(token, usuario.getId(), usuario.getNome(), usuario.getLogin(), usuario.getTipo().name());
    }

    @Transactional
    public UsuarioResponse criarUsuario(UsuarioRequest request) {
        if (usuarioRepository.existsByLogin(request.getLogin())) {
            throw new RuntimeException("Login já existe");
        }

        Usuario usuario = new Usuario();
        usuario.setLogin(request.getLogin());
        usuario.setSenha(passwordEncoder.encode(request.getSenha()));
        usuario.setNome(request.getNome());
        usuario.setEmail(request.getEmail());
        usuario.setTelefone(request.getTelefone());
        // Cadastro público é exclusivamente de alunos. Professores devem ser criados por fluxo administrativo protegido.
        usuario.setTipo(TipoUsuario.ALUNO);
        usuario.setAtivo(false);
        usuario.setBio(request.getBio());

        // O aluno precisa escolher instituição, curso e turma já cadastrados.
        if (request.getInstituicaoId() == null || request.getCursoId() == null || request.getTurmaId() == null) {
            throw new RuntimeException("Selecione instituição, curso e turma para concluir o cadastro");
        }
        Instituicao instituicao = instituicaoRepository.findById(request.getInstituicaoId())
                .orElseThrow(() -> new RuntimeException("Instituição não encontrada"));
        Curso curso = cursoRepository.findById(request.getCursoId())
                .orElseThrow(() -> new RuntimeException("Curso não encontrado"));
        Turma turma = turmaRepository.findById(request.getTurmaId())
                .orElseThrow(() -> new RuntimeException("Turma não encontrada"));
        if (curso.getInstituicao() == null || !curso.getInstituicao().getId().equals(instituicao.getId())) {
            throw new RuntimeException("O curso selecionado não pertence à instituição informada");
        }
        if (turma.getCurso() == null || !turma.getCurso().getId().equals(curso.getId())) {
            throw new RuntimeException("A turma selecionada não pertence ao curso informado");
        }
        usuario.setInstituicao(instituicao.getNome());

        usuario = usuarioRepository.save(usuario);

        Matricula matricula = new Matricula();
        matricula.setUsuario(usuario);
        matricula.setCurso(curso);
        matricula.setTurma(turma);
        matricula.setStatus(StatusMatricula.ATIVA);
        matriculaRepository.save(matricula);

        passwordService.emitirAtivacao(usuario);

        return UsuarioResponse.fromEntity(usuario);
    }

    @Transactional
    public UsuarioResponse criarUsuarioAdministrativo(UsuarioRequest request) {
        if (usuarioRepository.existsByLogin(request.getLogin())) throw new RuntimeException("Login já existe");
        Usuario usuario = new Usuario();
        usuario.setLogin(request.getLogin());
        usuario.setSenha(passwordEncoder.encode(request.getSenha()));
        usuario.setNome(request.getNome());
        usuario.setEmail(request.getEmail());
        usuario.setTelefone(request.getTelefone());
        usuario.setTipo(TipoUsuario.valueOf(request.getTipo().toUpperCase()));
        usuario.setInstituicao(request.getInstituicao());
        usuario.setBio(request.getBio());
        return UsuarioResponse.fromEntity(usuarioRepository.save(usuario));
    }

    @Transactional
    public void excluirUsuario(Long id) {
        if (!usuarioRepository.existsById(id)) throw new RuntimeException("Usuário não encontrado");
        usuarioRepository.deleteById(id);
    }

    public List<UsuarioResponse> listarUsuarios() {
        return usuarioRepository.findAll().stream()
                .map(UsuarioResponse::fromEntity)
                .toList();
    }

    /**
     * Alunos para o contador/tabela do dashboard do professor.
     * Inclui quem tem tipo ALUNO e também usuários legados com tipo USER que
     * possuem matrícula ATIVA (cadastros antigos matriculados na turma/aula),
     * evitando o "0 alunos" quando há aluno matriculado com tipo legado.
     * Sem duplicados, ordenado por nome.
     */
    public List<UsuarioResponse> listarAlunos() {
        java.util.Map<Long, Usuario> alunos = new java.util.LinkedHashMap<>();
        usuarioRepository.findByTipo(TipoUsuario.ALUNO).forEach(u -> alunos.put(u.getId(), u));
        matriculaRepository.findByStatus(StatusMatricula.ATIVA).forEach(m -> {
            Usuario u = m.getUsuario();
            if (u != null && u.getId() != null) {
                alunos.putIfAbsent(u.getId(), u);
            }
        });
        return alunos.values().stream()
                .sorted(java.util.Comparator.comparing(
                        u -> (u.getNome() != null ? u.getNome() : "").toLowerCase(java.util.Locale.ROOT)))
                .map(UsuarioResponse::fromEntity)
                .toList();
    }

    public UsuarioResponse buscarPorId(Long id) {
        return usuarioRepository.findById(id)
                .map(UsuarioResponse::fromEntity)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
    }

    public Usuario buscarEntidadePorId(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
    }

    public List<UsuarioResumoResponse> listarAlunosResumo() {
        return usuarioRepository.findByTipo(TipoUsuario.ALUNO).stream()
                .map(UsuarioResumoResponse::fromEntity)
                .toList();
    }

    /**
     * Colegas do usuário logado para o contador do aluno.
     * Antes devolvia só tipo ALUNO; aluno matriculado com tipo legado USER
     * aparecia para o professor (via matrícula) mas sumia para o aluno (0).
     * Agora: mesma turma/curso com matrícula ATIVA (inclui o próprio aluno
     * matriculado); sem matrícula, cai para tipo ALUNO + matriculados ativos.
     */
    public List<UsuarioResumoResponse> listarColegasResumo(Long usuarioId) {
        java.util.Map<Long, Usuario> colegas = new java.util.LinkedHashMap<>();
        List<Matricula> minhas = usuarioId == null ? List.of() : matriculaRepository.findByUsuarioId(usuarioId);
        java.util.Set<Long> minhasTurmas = new java.util.HashSet<>();
        java.util.Set<Long> meusCursos = new java.util.HashSet<>();
        minhas.forEach(m -> {
            if (m.getTurma() != null && m.getTurma().getId() != null) minhasTurmas.add(m.getTurma().getId());
            if (m.getCurso() != null && m.getCurso().getId() != null) meusCursos.add(m.getCurso().getId());
        });
        if (!minhasTurmas.isEmpty() || !meusCursos.isEmpty()) {
            matriculaRepository.findByStatus(StatusMatricula.ATIVA).forEach(m -> {
                boolean mesmaTurma = m.getTurma() != null && minhasTurmas.contains(m.getTurma().getId());
                boolean mesmoCurso = m.getCurso() != null && meusCursos.contains(m.getCurso().getId());
                Usuario u = m.getUsuario();
                if ((mesmaTurma || mesmoCurso) && u != null && u.getId() != null) {
                    colegas.putIfAbsent(u.getId(), u);
                }
            });
        }
        if (colegas.isEmpty()) {
            usuarioRepository.findByTipo(TipoUsuario.ALUNO).forEach(u -> colegas.put(u.getId(), u));
            matriculaRepository.findByStatus(StatusMatricula.ATIVA).forEach(m -> {
                Usuario u = m.getUsuario();
                if (u != null && u.getId() != null) colegas.putIfAbsent(u.getId(), u);
            });
        }
        // Garante o próprio aluno matriculado no contador, mesmo sem turma resolvida.
        if (usuarioId != null && !colegas.containsKey(usuarioId)) {
            usuarioRepository.findById(usuarioId).ifPresent(u -> colegas.put(u.getId(), u));
        }
        return colegas.values().stream()
                .sorted(java.util.Comparator.comparing(
                        u -> (u.getNome() != null ? u.getNome() : "").toLowerCase(java.util.Locale.ROOT)))
                .map(UsuarioResumoResponse::fromEntity)
                .toList();
    }

    @Transactional
    public PerfilResponse atualizarPerfil(Long id, PerfilRequest request) {
        Usuario usuario = usuarioRepository.findById(id).orElseThrow(() -> new RuntimeException("Usuário não encontrado"));
        if (request.getNome() != null) usuario.setNome(request.getNome().trim());
        if (request.getEmail() != null) usuario.setEmail(request.getEmail().trim());
        if (request.getTelefone() != null) usuario.setTelefone(request.getTelefone().trim());
        if (request.getAvatar() != null) usuario.setAvatar(request.getAvatar());
        if (request.getBio() != null) usuario.setBio(request.getBio().trim());
        if (request.getCpf() != null) usuario.setCpf(request.getCpf().trim());
        if (request.getCep() != null) usuario.setCep(request.getCep().trim());
        if (request.getLogradouro() != null) usuario.setLogradouro(request.getLogradouro().trim());
        if (request.getNumero() != null) usuario.setNumero(request.getNumero().trim());
        if (request.getComplemento() != null) usuario.setComplemento(request.getComplemento().trim());
        if (request.getBairro() != null) usuario.setBairro(request.getBairro().trim());
        if (request.getCidade() != null) usuario.setCidade(request.getCidade().trim());
        if (request.getUf() != null) usuario.setUf(request.getUf().trim().toUpperCase());
        return PerfilResponse.fromEntity(usuarioRepository.save(usuario));
    }

    @Transactional
    public UsuarioResponse atualizarUsuario(Long id, UsuarioRequest request) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Usuário não encontrado"));

        if (request.getNome() != null) usuario.setNome(request.getNome());
        if (request.getEmail() != null) usuario.setEmail(request.getEmail());
        if (request.getTelefone() != null) usuario.setTelefone(request.getTelefone());
        if (request.getInstituicao() != null) usuario.setInstituicao(request.getInstituicao());
        if (request.getBio() != null) usuario.setBio(request.getBio());
        if (request.getSenha() != null) usuario.setSenha(passwordEncoder.encode(request.getSenha()));

        usuario = usuarioRepository.save(usuario);
        return UsuarioResponse.fromEntity(usuario);
    }

    public List<UsuarioResponse> buscarAlunos(String nome) {
        return usuarioRepository.findByNomeContainingIgnoreCase(nome).stream()
                .filter(u -> u.getTipo() == TipoUsuario.ALUNO)
                .map(UsuarioResponse::fromEntity)
                .toList();
    }

    public List<UsuarioResponse> buscarProfessores() {
        return usuarioRepository.findByTipo(TipoUsuario.PROFESSOR).stream()
                .map(UsuarioResponse::fromEntity)
                .toList();
    }
}
