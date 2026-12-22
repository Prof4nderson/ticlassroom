import { createHash, timingSafeEqual } from "node:crypto";
//#region node_modules/.nitro/vite/services/ssr/assets/gate.server-qMaiz2hk.js
var portal_default = {
	site: {
		"eyebrow": "treinamento profissional Dev full stack & DevOps",
		"title": "Dev, AI e DevOps.",
		"description": "Artigos, apps e laboratórios visuais para transformar curiosidade em prática — um sinal de cada vez.",
		"featuredLabel": "Sinal em destaque",
		"status": "sistema online // conteúdo sincronizado"
	},
	featured: {
		"title": "Domine o CORS e ",
		"summary": "Importe dados em diversos formatos, e com o suporte do nosso agente AI especialista em arquitetura de dados, transforme, organize, e escreva um prompt estruturado, como um verdadeiro engenheiro. Experimente e sinta a diferença nos resultados.",
		"category": "Artigo principal",
		"date": "Atualizado hoje",
		"readTime": "7 min",
		"href": "https://ragmaster.professor-anderson.com",
		"image": "/manus-storage/labs-article-visual_c45bfa22.jpg",
		"signal": "01"
	},
	articles: [
		{
			"title": "Proxy reverso: ngnix (o chefe da portaria)",
			"summary": "Estruture a interface, escolha os dados e transforme cada etapa em uma experiência que pode ser explorada.",
			"category": "Front-end",
			"date": "20 ago 2026",
			"readTime": "6 min",
			"href": "#learning-labs",
			"signal": "02"
		},
		{
			"title": "Dados que explicam: visualização antes da complexidade",
			"summary": "Uma introdução ao uso de exemplos, relações e filtros para tornar conceitos técnicos mais claros.",
			"category": "Dados",
			"date": "18 ago 2026",
			"readTime": "4 min",
			"href": "#learning-labs",
			"signal": "03"
		},
		{
			"title": "Malware: O que observar em um projeto com containers",
			"summary": "Camadas, imagens e ciclo de vida: os pontos essenciais para ler uma arquitetura Docker com segurança.",
			"category": "DevOps",
			"date": "15 ago 2026",
			"readTime": "8 min",
			"href": "#learning-labs",
			"signal": "04"
		}
	],
	apps: [
		{
			"title": "SpringBoot Resort",
			"summary": "Projeto para estudo de engenharia de software, de gerenciamento de resort, totalmente integrado e com comunicação em tempo real entre os colaboradores. Conta com planejador de eventos e painel de cozinha. Versão aberta read-only.",
			"tag": "SpringBoot Resort",
			"href": "https://resort.professor-anderson.com",
			"accent": "cyan"
		},
		{
			"title": "DevOps Arena",
			"summary": "Estude e treine shell linux e ms powershell, e domine os arquivos de configuração de Docker e Kubernetes. Depois tente vencer o nosso DevopsPersonalTrainer. Quem mandar bem ainda pode compartilhar a conquista e fica gravado no pódio. Não tem moleza, nosso agente de IA dá algumas dicas e diz se está quente ou frio. Nunca dá a resposta... Só não vale trapacear... Frontend na mesma stack do classroom, codado em TypeScript,HTML e CSS com Vite🚀 Backend Node.js Express / Fastify Server. Para implementar um simulador realista dos ambientes, foi desenvolvido um parser baseado em expressões regulares (RegExp). Valida sintaxe sem AI. Pseudo compilador.",
			"tag": "Devops Arena",
			"href": "https://trainer.professor-anderson.com",
			"accent": "lime"
		},
		{
			"title": "RAGMASTER",
			"summary": "Builder de prompts,com RAG que ingere fontes em vários formatos, faz tratamento dos schemas e gera um prompt estruturado para injetar em LLMs. Pode ser usado para criar agentes de IA, construir aplicativos e qualquer outra finalidade de input para AI generativa. Foi desenvolvido levando em consideração algumas práticas de rotina de Arquitetura de Dados e Engenharia de Prompt. RAG Supabase e AI Agent usando um modelo qwen servido pela Groq. Frontend React codado usando Vite e Nitro. O Ai Agent transforma e organiza os dados, e após a sua revisão, é gerado um prompt estruturado do jeito que a LLM gosta. ",
			"tag": "ENGENHARIA DE SOFTWARE & DADOS",
			"href": "https://ragmaster.professor-anderson.com",
			"accent": "magenta"
		}
	],
	learningLabs: [
		{
			"title": "Lógica de programação para iniciantes",
			"summary": "Aprenda lógica de programação com exercícios divertidos",
			"level": "fundamentos",
			"progress": 72,
			"href": "labs/01logica.html"
		},
		{
			"title": "Trilha Java SpringBoot primeiro projeto",
			"summary": "Projeto já configurado com Security e autenticação Jwt.",
			"level": "intermediário",
			"progress": 48,
			"href": "/instructions.html"
		},
		{
			"title": "Proxy Reverso",
			"summary": "Os sinais essenciais para entender conexões e infraestrutura.",
			"level": "fundamentos",
			"progress": 31,
			"href": "#artigos"
		}
	],
	studentAccess: {
		"title": "Estamos preparando boas novidades",
		"summary": "Em alguns dias estará disponível nosso app de aulas, com diversas disciplinas de Dev e DevOps. Aguarde...",
		"items": [
			"Trilhas interativas",
			"Prática supervisionada",
			"Aulas online ao vivo"
		],
		"href": "#acesso"
	},
	news: [
		{
			"title": "Quem tem medo do CORS?",
			"summary": "Domine o sentinela implacável dos backends java e veja na prática o motivo do springboot ser o backend numero um entre os sistemas corporativos.",
			"date": "01 set 2026",
			"category": "Senior Java"
		},
		{
			"title": "Proxy Reverso",
			"summary": "Projeto inicial SpringBoot com Security e autenticação Jwt",
			"date": "31 ago 2026",
			"category": "Trilha",
			"href": "/labs/nginx.html"
		},
		{
			"title": "Espaço de dúvidas aberto para a turma",
			"summary": "Envie perguntas e acompanhe respostas no portal.",
			"date": "18 ago 2026",
			"category": "Turma"
		}
	],
	downloads: [
		{
			"title": "Kit inicial de front-end",
			"summary": "Estrutura base, tokens de design e componentes para começar um laboratório visual.",
			"format": "ZIP",
			"size": "2,4 MB",
			"category": "Front-end",
			"href": "#downloads"
		},
		{
			"title": "Guia de comandos Docker",
			"summary": "Referência rápida de imagens, camadas e ciclo de vida dos containers.",
			"format": "PDF",
			"size": "860 KB",
			"category": "DevOps",
			"href": "#downloads"
		},
		{
			"title": "Dataset de exemplo — SQL visual",
			"summary": "Tabelas e relações prontas para praticar consultas no laboratório de dados.",
			"format": "CSV",
			"size": "1,1 MB",
			"category": "Dados",
			"href": "#downloads"
		},
		{
			"title": "Slides da turma",
			"summary": "Material de apoio das aulas com anotações e exercícios propostos.",
			"format": "PDF",
			"size": "3,8 MB",
			"category": "Turma",
			"href": "#downloads"
		}
	]
};
/**
* Comparação em tempo constante (hash para evitar vazar o tamanho da senha).
* Funciona igual em Windows (dev) e Linux (produção) — usa apenas node:crypto.
*/
function passwordMatches(input, expected) {
	return timingSafeEqual(createHash("sha256").update(input, "utf8").digest(), createHash("sha256").update(expected, "utf8").digest());
}
function getPortalData() {
	return portal_default;
}
//#endregion
export { getPortalData, passwordMatches };
