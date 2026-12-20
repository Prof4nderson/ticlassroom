# Spring Boot: do zero à arquitetura de uma API

## Cover
Spring Boot: do zero à arquitetura de uma API
Uma jornada visual pela criação de aplicações Java modernas

## Slide 1
### Menos decisões repetitivas, mais código de negócio
Configurar uma aplicação web Java manualmente espalha decisões antes do primeiro endpoint: dependências, servidor, componentes, conexão, banco e observabilidade.

**Spring Framework** fornece o contêiner, DI, MVC e o ecossistema de módulos. **Spring Boot** adiciona opinião, convenções e configuração automática para reduzir o atrito inicial — sem esconder a arquitetura.

> A ideia não é remover escolhas. É adiar escolhas repetitivas até que elas realmente importem.

Fonte: documentação oficial do Spring Boot.

## Slide 2
### A definição em uma linha
Código Java + dependências → **Spring Boot** → aplicação stand-alone em execução

- **Opinião:** defaults sensatos para cenários comuns.
- **Autoconfiguração:** configura componentes a partir do classpath e das condições encontradas.
- **Executável:** pode ser iniciado com `java -jar`, sem um servidor externo obrigatório.

Fonte: Spring Boot Reference Documentation.

## Slide 3
### Sete atalhos que mudam o começo
- **Auto-configuration:** menos configuração inicial repetitiva.
- **Starters:** dependências agrupadas por intenção.
- **Servidor embarcado:** executar a aplicação como processo autocontido.
- **DI / IoC:** o contêiner conecta objetos por você.
- **Configuração externa:** mesmo código, ambientes diferentes.
- **Actuator:** saúde e métricas para operar com visibilidade.
- **Produção:** recursos não funcionais sem exigir um projeto paralelo.

## Slide 4
### Starters são kits de intenção
Você declara o que a aplicação precisa; Maven ou Gradle resolve o conjunto compatível.

- `spring-boot-starter-web` → HTTP e aplicações web
- `spring-boot-starter-data-jpa` → persistência com JPA
- `spring-boot-starter-validation` → validação de entradas
- `spring-boot-starter-test` → base para testes

**Regra mental:** starter organiza o ponto de partida; não substitui o entendimento das dependências.

## Slide 5
### A aplicação nasce em duas linhas
```java
@SpringBootApplication
public class CatalogApplication {
    public static void main(String[] args) {
        SpringApplication.run(CatalogApplication.class, args);
    }
}
```

`@SpringBootApplication` reúne configuração, autoconfiguração e varredura de componentes.

`SpringApplication.run(...)` cria o contexto e inicia o servidor embarcado quando aplicável.

## Slide 6
### O primeiro endpoint: pequeno, mas completo
```java
@RestController
@RequestMapping("/produtos")
public class ProductController {

    @GetMapping
    public List<String> listar() {
        return List.of("Caderno", "Caneta");
    }
}
```

A anotação transforma a classe em componente web; o método mapeia uma entrada HTTP para uma resposta JSON.

## Slide 7
### Camadas: cada parte tem um trabalho
**Cliente** → **Controller** → **Service** → **Repository** → **Banco de dados**

- **Controller:** recebe e responde HTTP.
- **Service:** concentra regras de negócio.
- **Repository:** encapsula o acesso a dados.
- **Banco:** persiste informações.

Separar responsabilidades melhora testes e manutenção; em aplicações pequenas, a divisão pode ser ajustada com critério.

## Slide 8
### Siga o GET `/produtos`
1. **Entrada:** o cliente envia uma requisição HTTP.
2. **Controller:** valida formato e delega.
3. **Service:** aplica a regra de negócio.
4. **Repository:** consulta os dados.
5. **Saída:** objetos Java são serializados em JSON.

**Movimento-chave:** a requisição avança; a resposta retorna pelo mesmo caminho em sentido inverso.

## Slide 9
### O contêiner conecta as dependências
IoC significa **inversão de controle**: a classe declara o que precisa; o contêiner cria e conecta os objetos gerenciados, chamados **beans**.

```java
@RestController
public class ProductController {
    private final ProductService service;

    public ProductController(ProductService service) {
        this.service = service;
    }
}
```

**Injeção por construtor:** dependências explícitas, objeto mais testável e estado mais previsível.

Fonte: Spring Framework Reference Documentation.

## Slide 10
### A mesma aplicação, vários ambientes
`application.properties` ou `application.yml` externalizam decisões que mudam fora do código.

```properties
server.port=8080
spring.datasource.url=${DB_URL}
```

Perfis como `dev`, `test` e `prod` permitem adaptar execução, banco e logs.

**Cuidado:** segredos ficam fora do repositório, em variáveis de ambiente ou gerenciadores apropriados.

Fonte: Spring Boot Externalized Configuration.

## Slide 11
### Uma API saudável evolui com método
**Qualidade:** testar comportamento, validar entradas e tratar erros de forma centralizada.

**Operação:** registrar logs úteis, medir o que importa e expor health checks com acesso controlado. O **Spring Boot Actuator** apoia essa visibilidade; segurança e exposição dos endpoints continuam sendo responsabilidade do projeto.

**Próximos passos:** criar o projeto → construir um endpoint → separar regra e persistência → configurar o ambiente → testar, observar e evoluir.

**Síntese:** convenções aceleram o início; arquitetura organiza o crescimento; qualidade acompanha cada etapa.

### Referências essenciais
Spring Boot Reference Documentation · Spring Framework Reference Documentation
