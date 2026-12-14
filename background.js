// src/providers/catalog.ts
var METERED = "metered";
var PLAN = "plan";
var VERIFIED_AT = "2026-11-27";
function preset(e) {
  return {
    id: e.id,
    name: e.name,
    nameZh: e.nameZh,
    aliases: e.aliases,
    group: e.group,
    billing: e.billing,
    baseUrl: e.baseUrl,
    editableBaseUrl: false,
    protocol: e.protocol ?? "openai",
    auth: e.auth ?? "bearer",
    modelsPath: "/models",
    contextWindow: e.contextWindow,
    suggestedModels: e.suggestedModels ?? [],
    docsUrl: e.docsUrl,
    verifiedAt: e.verifiedAt ?? VERIFIED_AT,
    probeStatus: e.probeStatus ?? 401,
    priority: e.priority ?? 0,
    note: e.note
  };
}
var CN_ENTRIES = [
  {
    id: "deepseek",
    name: "DeepSeek",
    nameZh: "\u6DF1\u5EA6\u6C42\u7D22",
    aliases: ["dpsk", "ds", "deep seek", "shen du qiu suo", "shenduqiusuo", "\u6DF1\u5EA6\u6C42\u7D22"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://api.deepseek.com",
    contextWindow: 128e3,
    docsUrl: "https://platform.deepseek.com/api_docs",
    priority: 10
  },
  {
    id: "zhipu",
    name: "\u667A\u8C31 GLM",
    nameZh: "\u667A\u8C31\u6E05\u8A00 / BigModel",
    aliases: ["zp", "zhi pu", "zhipu", "glm", "bigmodel", "\u667A\u8C31", "\u667A\u8C31\u6E05\u8A00"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    contextWindow: 2e5,
    docsUrl: "https://open.bigmodel.cn/dev/api",
    priority: 10
  },
  {
    id: "zai-coding-cn",
    name: "\u667A\u8C31 GLM Coding \u56FD\u5185",
    nameZh: "\u7F16\u7801\u5957\u9910\uFF08\u56FD\u5185\uFF09",
    aliases: ["zhipu coding", "glm coding", "coding plan", "zp coding", "\u667A\u8C31coding", "\u667A\u8C31\u5957\u9910"],
    group: "cn",
    billing: PLAN,
    baseUrl: "https://open.bigmodel.cn/api/coding/paas/v4",
    contextWindow: 2e5,
    note: "\u7F16\u7801\u5957\u9910\u7AEF\u70B9\uFF0Ckey \u4E0E\u6309\u91CF\u7248\u4E0D\u540C",
    priority: 10
  },
  {
    id: "zai-coding",
    name: "Z.ai Coding \u6D77\u5916",
    nameZh: "\u667A\u8C31\u6D77\u5916\u7F16\u7801\u5957\u9910",
    aliases: ["zai", "z.ai", "zai coding", "zai hai wai", "\u667A\u8C31\u6D77\u5916"],
    group: "cn",
    billing: PLAN,
    baseUrl: "https://api.z.ai/api/coding/paas/v4",
    contextWindow: 2e5,
    note: "\u7F16\u7801\u5957\u9910\u7AEF\u70B9\uFF0Ckey \u4E0E\u6309\u91CF\u7248\u4E0D\u540C"
  },
  {
    id: "dashscope",
    name: "\u963F\u91CC\u901A\u4E49\u5343\u95EE",
    nameZh: "DashScope / \u767E\u70BC",
    aliases: ["ty", "qw", "tongyi", "qwen", "dashscope", "bailian", "aliyun", "\u901A\u4E49", "\u5343\u95EE", "\u767E\u70BC", "\u963F\u91CC\u4E91"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    contextWindow: 131072,
    docsUrl: "https://help.aliyun.com/zh/model-studio/",
    priority: 10
  },
  {
    id: "dashscope-intl",
    name: "\u963F\u91CC\u4E91\u767E\u70BC\u56FD\u9645",
    nameZh: "DashScope International",
    aliases: ["dashscope intl", "bailian intl", "qwen intl", "\u56FD\u9645\u7248\u901A\u4E49"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1",
    contextWindow: 131072
  },
  {
    id: "qwen-token-plan-cn",
    name: "\u5343\u95EE Token Plan \u56FD\u5185",
    nameZh: "\u8BA2\u9605\u5957\u9910\uFF08\u56FD\u5185\uFF09",
    aliases: ["qwen plan", "qw plan", "qwen token plan", "tongyi plan", "\u5343\u95EE\u5957\u9910", "\u5343\u95EE\u5957\u9910 \u56FD\u5185"],
    group: "cn",
    billing: PLAN,
    baseUrl: "https://token-plan.maas.qianwenaiapi.com/compatible-mode/v1",
    contextWindow: 262144,
    note: "\u8BA2\u9605\u5957\u9910\uFF0C\u989D\u5EA6\u5185\u4E0D\u8BA1 token",
    priority: 10
  },
  {
    id: "qwen-token-plan",
    name: "\u5343\u95EE Token Plan \u56FD\u9645",
    nameZh: "\u8BA2\u9605\u5957\u9910\uFF08\u56FD\u9645\uFF09",
    aliases: ["qwen plan intl", "qwen token plan intl", "\u5343\u95EE\u5957\u9910 \u56FD\u9645"],
    group: "cn",
    billing: PLAN,
    baseUrl: "https://token-plan.maas.qwencloudapi.com/compatible-mode/v1",
    contextWindow: 262144,
    note: "\u8BA2\u9605\u5957\u9910\uFF0C\u989D\u5EA6\u5185\u4E0D\u8BA1 token"
  },
  {
    id: "qwen-token-plan-individual-cn",
    name: "\u5343\u95EE Token Plan \u4E2A\u4EBA\u7248\uFF08\u56FD\u5185\uFF09",
    nameZh: "\u4E2A\u4EBA\u8BA2\u9605\uFF08\u56FD\u5185\uFF09",
    aliases: ["qwen individual", "qwen plan personal", "\u5343\u95EE\u4E2A\u4EBA\u7248"],
    group: "cn",
    billing: PLAN,
    baseUrl: "https://token-plan.maas.qianwenaiapi.com/compatible-mode/v1",
    contextWindow: 262144
  },
  {
    id: "qwen-token-plan-individual",
    name: "\u5343\u95EE Token Plan \u4E2A\u4EBA\u7248\uFF08\u56FD\u9645\uFF09",
    nameZh: "\u4E2A\u4EBA\u8BA2\u9605\uFF08\u56FD\u9645\uFF09",
    aliases: ["qwen individual intl", "\u5343\u95EE\u4E2A\u4EBA\u7248\u56FD\u9645"],
    group: "cn",
    billing: PLAN,
    baseUrl: "https://token-plan.maas.qwencloudapi.com/compatible-mode/v1",
    contextWindow: 262144
  },
  {
    id: "moonshot",
    name: "\u6708\u4E4B\u6697\u9762 Kimi",
    nameZh: "Moonshot AI",
    aliases: ["kimi", "moonshot", "yue zhi an mian", "yuezhi", "\u6708\u4E4B\u6697\u9762", "\u6708\u6697"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://api.moonshot.cn/v1",
    contextWindow: 262144,
    docsUrl: "https://platform.moonshot.cn/docs",
    priority: 10
  },
  {
    id: "moonshot-intl",
    name: "Moonshot \u56FD\u9645",
    nameZh: "Kimi \u56FD\u9645\u7248",
    aliases: ["kimi intl", "moonshot intl", "kimi \u56FD\u9645"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://api.moonshot.ai/v1",
    contextWindow: 262144
  },
  {
    id: "kimi-coding",
    name: "Kimi Coding \u5957\u9910",
    nameZh: "\u7F16\u7801\u8BA2\u9605",
    aliases: ["kimi coding", "kimi plan", "kimi\u5957\u9910", "kimi coding plan"],
    group: "cn",
    billing: PLAN,
    baseUrl: "https://api.kimi.com/coding/v1",
    contextWindow: 262144,
    note: "\u7F16\u7801\u5957\u9910\u7AEF\u70B9",
    priority: 10
  },
  {
    id: "xiaomi-token-plan-cn",
    name: "\u5C0F\u7C73 MiMo Token Plan \u56FD\u5185",
    nameZh: "MiMo \u8BA2\u9605\u5957\u9910\uFF08\u56FD\u5185\uFF09",
    aliases: ["xm", "xiaomi", "mimo", "xiaomi mimo", "\u5C0F\u7C73", "mimo plan", "xiaomi plan", "xiaomi token plan", "\u5C0F\u7C73\u5957\u9910"],
    group: "cn",
    billing: PLAN,
    baseUrl: "https://token-plan-cn.xiaomimimo.com/v1",
    contextWindow: 1048576,
    suggestedModels: ["mimo-v2.6-flash"],
    note: "1M \u4E0A\u4E0B\u6587\uFF1B\u56DE\u586B assistant \u5386\u53F2\u9700\u5E26 reasoning_content",
    priority: 10
  },
  {
    id: "xiaomi-token-plan-sgp",
    name: "\u5C0F\u7C73 MiMo Token Plan \u65B0\u52A0\u5761",
    nameZh: "MiMo \u8BA2\u9605\u5957\u9910\uFF08SG\uFF09",
    aliases: ["xm sgp", "xiaomi sg", "xiaomi singapore", "\u65B0\u52A0\u5761 mimo", "\u5C0F\u7C73\u65B0\u52A0\u5761"],
    group: "cn",
    billing: PLAN,
    baseUrl: "https://token-plan-sgp.xiaomimimo.com/v1",
    contextWindow: 1048576,
    suggestedModels: ["mimo-v2.6-flash"]
  },
  {
    id: "xiaomi-token-plan-ams",
    name: "\u5C0F\u7C73 MiMo Token Plan \u963F\u59C6\u65AF\u7279\u4E39",
    nameZh: "MiMo \u8BA2\u9605\u5957\u9910\uFF08EU\uFF09",
    aliases: ["xm ams", "xiaomi ams", "xiaomi eu", "\u6B27\u6D32 mimo", "\u5C0F\u7C73\u6B27\u6D32"],
    group: "cn",
    billing: PLAN,
    baseUrl: "https://token-plan-ams.xiaomimimo.com/v1",
    contextWindow: 1048576,
    suggestedModels: ["mimo-v2.6-flash"]
  },
  {
    id: "xiaomi",
    name: "\u5C0F\u7C73 MiMo \u5B98\u65B9 API",
    nameZh: "\u6309\u91CF\u4ED8\u8D39",
    aliases: ["mimo api", "xiaomi official", "mi mo", "\u5C0F\u7C73\u5B98\u65B9"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://api.xiaomimimo.com/v1",
    contextWindow: 1048576,
    suggestedModels: ["mimo-v2.6-flash"]
  },
  {
    id: "siliconflow",
    name: "\u7845\u57FA\u6D41\u52A8",
    nameZh: "SiliconFlow",
    aliases: ["sf", "guiji", "siliconflow", "silicon", "\u7845\u57FA", "\u7845\u57FA\u6D41\u52A8"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://api.siliconflow.cn/v1",
    contextWindow: 128e3,
    docsUrl: "https://docs.siliconflow.cn/",
    priority: 10
  },
  {
    id: "volcengine",
    name: "\u706B\u5C71\u65B9\u821F",
    nameZh: "\u8C46\u5305 / Ark",
    aliases: ["ark", "doubao", "volcengine", "huoshan", "\u8C46\u5305", "\u706B\u5C71", "\u65B9\u821F"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://ark.cn-beijing.volces.com/api/v3",
    contextWindow: 262144,
    note: "model \u901A\u5E38\u8981\u586B\u63A8\u7406\u63A5\u5165\u70B9 ID\uFF08ep- \u5F00\u5934\uFF09"
  },
  {
    id: "qianfan",
    name: "\u767E\u5EA6\u5343\u5E06",
    nameZh: "\u6587\u5FC3\u4E00\u8A00",
    aliases: ["qf", "baidu", "qianfan", "ernie", "wenxin", "\u767E\u5EA6", "\u6587\u5FC3", "\u5343\u5E06"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://qianfan.baidubce.com/v2",
    contextWindow: 131072
  },
  {
    id: "hunyuan",
    name: "\u817E\u8BAF\u6DF7\u5143",
    nameZh: "Hunyuan",
    aliases: ["hy", "tencent", "hunyuan", "\u817E\u8BAF", "\u6DF7\u5143"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://api.hunyuan.cloud.tencent.com/v1",
    contextWindow: 131072
  },
  {
    id: "xfyun",
    name: "\u8BAF\u98DE\u661F\u706B",
    nameZh: "iFlytek Spark",
    aliases: ["xf", "iflytek", "xinghuo", "spark", "\u8BAF\u98DE", "\u661F\u706B"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://spark-api-open.xf-yun.com/v1",
    contextWindow: 131072,
    note: "Key \u7528\u63A7\u5236\u53F0\u7684 APIPassword"
  },
  {
    id: "stepfun",
    name: "\u9636\u8DC3\u661F\u8FB0",
    nameZh: "StepFun",
    aliases: ["step", "stepfun", "jieyue", "\u9636\u8DC3", "\u661F\u8FB0"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://api.stepfun.com/v1",
    contextWindow: 131072
  },
  {
    id: "minimax",
    name: "MiniMax",
    nameZh: "\u6D77\u87BA AI\uFF08OpenAI \u517C\u5BB9\uFF09",
    aliases: ["minimax", "mm", "hailuo", "\u6D77\u87BA", "abab"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://api.minimax.chat/v1",
    contextWindow: 245760
  },
  {
    id: "minimax-cn",
    name: "MiniMax \u56FD\u9645",
    nameZh: "Anthropic \u517C\u5BB9\u7AEF\u70B9",
    aliases: ["minimax intl", "hailuo intl", "minimax \u56FD\u9645"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://api.minimaxi.com/anthropic",
    contextWindow: 245760,
    note: "Anthropic \u534F\u8BAE\u7AEF\u70B9\uFF0C\u9700 anthropic \u9002\u914D\u5668\uFF08v3.1 \u652F\u6301\uFF09"
  },
  {
    id: "baichuan",
    name: "\u767E\u5DDD\u667A\u80FD",
    nameZh: "Baichuan",
    aliases: ["bc", "baichuan", "\u767E\u5DDD"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://api.baichuan-ai.com/v1",
    contextWindow: 131072
  },
  {
    id: "sensenova",
    name: "\u5546\u6C64\u65E5\u65E5\u65B0",
    nameZh: "SenseNova",
    aliases: ["st", "sensenova", "shangtang", "sense", "\u5546\u6C64", "\u65E5\u65E5\u65B0"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://api.sensenova.cn/compatible-mode/v1",
    contextWindow: 131072
  },
  {
    id: "internlm",
    name: "\u4E66\u751F\u6D66\u8BED",
    nameZh: "InternLM",
    aliases: ["shusheng", "internlm", "\u4E66\u751F", "\u6D66\u8BED", "puyu"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://internlm.intern-ai.org.cn/api/v1",
    contextWindow: 131072
  },
  {
    id: "ant-ling",
    name: "\u8682\u8681\u7075\u5149",
    nameZh: "Ant Ling",
    aliases: ["lingguang", "ant", "mayi", "antling", "\u8682\u8681", "\u7075\u5149"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://api.ant-ling.com/v1",
    contextWindow: 131072
  },
  {
    id: "ai302",
    name: "302.AI",
    nameZh: "\u805A\u5408\u5E73\u53F0",
    aliases: ["302", "ai302", "sanlingger", "\u4E09\u96F6\u4E8C"],
    group: "cn",
    billing: METERED,
    baseUrl: "https://api.302.ai/v1",
    contextWindow: 128e3
  }
];
var INTL_ENTRIES = [
  {
    id: "openrouter",
    name: "OpenRouter",
    nameZh: "\u6A21\u578B\u805A\u5408",
    aliases: ["or", "router", "open router", "\u805A\u5408\u5E73\u53F0", "juhe"],
    group: "aggregator",
    billing: METERED,
    baseUrl: "https://openrouter.ai/api/v1",
    contextWindow: 2e5,
    docsUrl: "https://openrouter.ai/docs",
    priority: 10
  },
  {
    id: "openai",
    name: "OpenAI",
    nameZh: "GPT",
    aliases: ["gpt", "oa", "chatgpt", "open ai"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://api.openai.com/v1",
    contextWindow: 4e5,
    priority: 10
  },
  {
    id: "gemini-openai",
    name: "Google Gemini",
    nameZh: "OpenAI \u517C\u5BB9\u5C42",
    aliases: ["gemini", "gmn", "google", "ge miao", "\u8C37\u6B4C", "\u53CC\u5B50\u661F", "bard"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    contextWindow: 1048576,
    note: "OpenAI \u517C\u5BB9\u5C42\uFF1Bbase \u5FC5\u987B\u4EE5 /openai \u7ED3\u5C3E",
    priority: 10
  },
  {
    id: "groq",
    name: "Groq",
    nameZh: "\u4F4E\u5EF6\u8FDF\u63A8\u7406",
    aliases: ["groq", "gorq", "fast", "\u4F4E\u5EF6\u8FDF"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://api.groq.com/openai/v1",
    contextWindow: 131072
  },
  {
    id: "mistral",
    name: "Mistral",
    nameZh: "Mistral AI",
    aliases: ["mistral", "ms", "mis tral"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://api.mistral.ai",
    contextWindow: 131072
  },
  {
    id: "xai",
    name: "xAI Grok",
    nameZh: "Grok",
    aliases: ["xai", "grok", "\u9A6C\u65AF\u514B", "x ai"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://api.x.ai/v1",
    contextWindow: 262144
  },
  {
    id: "together",
    name: "Together AI",
    nameZh: "\u5F00\u6E90\u6A21\u578B\u6258\u7BA1",
    aliases: ["together", "tog", "together ai"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://api.together.ai/v1",
    contextWindow: 131072
  },
  {
    id: "deepinfra",
    name: "DeepInfra",
    nameZh: "\u5F00\u6E90\u6A21\u578B\u6258\u7BA1",
    aliases: ["deepinfra", "di", "deep infra"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://api.deepinfra.com/v1/openai",
    contextWindow: 131072
  },
  {
    id: "cerebras",
    name: "Cerebras",
    nameZh: "\u8D85\u9AD8\u901F\u63A8\u7406",
    aliases: ["cerebras", "cb", "cere braz"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://api.cerebras.ai/v1",
    contextWindow: 131072
  },
  {
    id: "perplexity",
    name: "Perplexity",
    nameZh: "\u8054\u7F51\u641C\u7D22\u6A21\u578B",
    aliases: ["ppl", "pplx", "perplexity", "\u8054\u7F51"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://api.perplexity.ai",
    contextWindow: 131072
  },
  {
    id: "novita",
    name: "Novita AI",
    nameZh: "\u6A21\u578B\u6258\u7BA1",
    aliases: ["novita", "nv", "novita ai"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://api.novita.ai/v3/openai",
    contextWindow: 131072
  },
  {
    id: "nebius",
    name: "Nebius AI Studio",
    nameZh: "\u6A21\u578B\u6258\u7BA1",
    aliases: ["nebius", "nb", "nebius ai"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://api.studio.nebius.ai/v1",
    contextWindow: 131072
  },
  {
    id: "chutes",
    name: "Chutes",
    nameZh: "\u53BB\u4E2D\u5FC3\u5316\u63A8\u7406",
    aliases: ["chutes", "ct", "chute"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://llm.chutes.ai/v1",
    contextWindow: 131072
  },
  {
    id: "baseten",
    name: "Baseten",
    nameZh: "\u6A21\u578B\u90E8\u7F72\u5E73\u53F0",
    aliases: ["baseten", "bt", "base ten"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://inference.baseten.co/v1",
    contextWindow: 131072
  },
  {
    id: "huggingface",
    name: "Hugging Face Router",
    nameZh: "\u62B1\u62B1\u8138",
    aliases: ["hf", "huggingface", "\u62B1\u62B1\u8138", "hugging face"],
    group: "aggregator",
    billing: METERED,
    baseUrl: "https://router.huggingface.co/v1",
    contextWindow: 131072
  },
  {
    id: "vercel-ai-gateway",
    name: "Vercel AI Gateway",
    nameZh: "\u6A21\u578B\u7F51\u5173",
    aliases: ["vercel", "vgw", "vercel gateway", "ai gateway"],
    group: "aggregator",
    billing: METERED,
    baseUrl: "https://ai-gateway.vercel.sh/v1",
    contextWindow: 2e5
  },
  {
    id: "meta",
    name: "Meta",
    nameZh: "Llama",
    aliases: ["meta", "llama", "lama", "\u5143\u5B87\u5B99"],
    group: "intl",
    billing: METERED,
    baseUrl: "https://api.meta.ai/v1",
    contextWindow: 131072
  }
];
var LOCAL_ENTRIES = [
  {
    id: "ollama",
    name: "Ollama \u672C\u5730",
    nameZh: "\u672C\u673A\u6A21\u578B",
    aliases: ["ollama", "ola", "\u672C\u5730", "ben di", "local"],
    group: "local",
    billing: METERED,
    baseUrl: "http://localhost:11434/v1",
    contextWindow: 32768,
    note: "\u9700\u8981\u672C\u673A\u8FD0\u884C Ollama\uFF0C\u5E76\u8BBE\u7F6E OLLAMA_ORIGINS \u5141\u8BB8\u6269\u5C55\u8BBF\u95EE",
    priority: 10
  },
  {
    id: "lmstudio",
    name: "LM Studio \u672C\u5730",
    nameZh: "\u672C\u673A\u6A21\u578B",
    aliases: ["lmstudio", "lm studio", "lm", "\u672C\u5730", "ben di", "local"],
    group: "local",
    billing: METERED,
    baseUrl: "http://localhost:1234/v1",
    contextWindow: 32768,
    note: "\u9700\u8981\u5728 LM Studio \u91CC\u542F\u52A8 Local Server"
  }
];
var CUSTOM_PROVIDER = {
  id: "custom",
  name: "\u81EA\u5B9A\u4E49\u4F9B\u5E94\u5546",
  nameZh: "\u4EFB\u610F OpenAI \u517C\u5BB9\u5730\u5740",
  aliases: ["custom", "zidingyi", "\u81EA\u5B9A\u4E49", "odm", "\u5176\u5B83", "other"],
  group: "custom",
  billing: METERED,
  baseUrl: "",
  editableBaseUrl: true,
  protocol: "openai",
  auth: "bearer",
  modelsPath: "/models",
  contextWindow: 131072,
  suggestedModels: [],
  note: "\u586B\u5199\u4EFB\u610F OpenAI \u517C\u5BB9\u7684 base URL\uFF08\u5982\u81EA\u5EFA\u7F51\u5173\u3001\u53CD\u5411\u4EE3\u7406\uFF09"
};
var PROVIDER_CATALOG = [
  ...CN_ENTRIES.map(preset),
  ...INTL_ENTRIES.map(preset),
  ...LOCAL_ENTRIES.map(preset)
];
var ALL_PROVIDERS = [...PROVIDER_CATALOG, CUSTOM_PROVIDER];
function findProvider(id) {
  return ALL_PROVIDERS.find((p) => p.id === id);
}

// src/providers/quirks.ts
var DEFAULT_QUIRK = {
  thinkingParam: "none",
  maxTokensField: "max_tokens",
  requiresReasoningContent: false
};
var REASONING_EFFORT_PROVIDERS = /* @__PURE__ */ new Set(["openai", "xai", "meta"]);
function quirksFor(presetId) {
  if (presetId.startsWith("qwen") || presetId.startsWith("dashscope")) {
    return { ...DEFAULT_QUIRK, thinkingParam: "enable_thinking" };
  }
  if (presetId.startsWith("zhipu") || presetId.startsWith("zai") || presetId === "deepseek") {
    return { ...DEFAULT_QUIRK, thinkingParam: "thinking" };
  }
  if (presetId.startsWith("xiaomi")) {
    return {
      ...DEFAULT_QUIRK,
      thinkingParam: "thinking",
      requiresReasoningContent: true,
      // 小米 MiMo 只映射了 off / high，low 要归一到 high
      allowedLevels: ["off", "high"]
    };
  }
  if (REASONING_EFFORT_PROVIDERS.has(presetId)) {
    return { ...DEFAULT_QUIRK, thinkingParam: "reasoning_effort" };
  }
  return DEFAULT_QUIRK;
}
function normalizeLevel(preset2, level) {
  const quirk = quirksFor(preset2.id);
  if (quirk.thinkingParam === "none") return "off";
  if (!quirk.allowedLevels) return level;
  if (quirk.allowedLevels.includes(level)) return level;
  if (level === "low") return quirk.allowedLevels.includes("high") ? "high" : "off";
  return "off";
}
function thinkingParams(preset2, level) {
  const quirk = quirksFor(preset2.id);
  const effective = normalizeLevel(preset2, level);
  switch (quirk.thinkingParam) {
    case "enable_thinking":
      if (effective === "off") return { enable_thinking: false };
      return effective === "high" ? { enable_thinking: true, thinking_budget: 4096 } : { enable_thinking: true };
    case "thinking":
      return { thinking: { type: effective === "off" ? "disabled" : "enabled" } };
    case "reasoning_effort":
      if (effective === "off") return {};
      return { reasoning_effort: effective };
    default:
      return {};
  }
}
function applyThinkingPolicy(body, preset2, level = "off") {
  return Object.assign(body, thinkingParams(preset2, level));
}
function prepareMessages(messages, preset2) {
  const quirk = quirksFor(preset2.id);
  if (!quirk.requiresReasoningContent) return messages;
  return messages.map(
    (m) => m.role === "assistant" && m.reasoning_content === void 0 ? { ...m, reasoning_content: "" } : m
  );
}

// src/providers/sse.ts
function createBaseSseDeltaParser(extractCompleted, onMeta) {
  let buffer = "";
  let done = false;
  let sawDelta = false;
  function parseEvent(event) {
    const dataLines = event.split("\n").filter((line) => line.startsWith("data:"));
    if (dataLines.length === 0) return null;
    const data = dataLines.map((line) => line.slice(5).trimStart()).join("\n").trim();
    if (!data) return null;
    if (data === "[DONE]") {
      done = true;
      return null;
    }
    try {
      const json = JSON.parse(data);
      if (json.type === "error" || json.type === "response.failed") {
        const respErr = json.response?.error?.message ?? json.error?.message;
        if (typeof respErr === "string" && respErr.trim()) {
          onMeta?.onError?.(respErr.trim());
        }
        if (json.type === "response.failed") {
          onMeta?.onCompleted?.(json.response ?? json);
          done = true;
        }
        return null;
      }
      if (json.type === "response.completed" || json.type === "response.done" || json.type === "response.incomplete") {
        const payload = json.response ?? json;
        onMeta?.onCompleted?.(payload);
        const fallback = !sawDelta && extractCompleted ? extractCompleted(payload) : "";
        done = true;
        return fallback || null;
      }
      if (json.type === "response.output_text.delta") {
        const d = typeof json.delta === "string" ? json.delta : json.delta && typeof json.delta === "object" && typeof json.delta.text === "string" ? json.delta.text : null;
        if (d) sawDelta = true;
        return d;
      }
      if (json.type === "response.output_text.done") {
        if (!sawDelta && typeof json.text === "string" && json.text) {
          sawDelta = true;
          return json.text;
        }
        return null;
      }
      const choice = json.choices?.[0];
      const delta = choice?.delta?.content ?? choice?.text;
      if (typeof delta === "string") {
        if (delta) sawDelta = true;
        return delta;
      }
      return null;
    } catch {
      return null;
    }
  }
  function drain(final) {
    const out = [];
    let idx;
    while ((idx = buffer.indexOf("\n\n")) >= 0) {
      const event = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const delta = parseEvent(event);
      if (delta) out.push(delta);
      if (done) {
        buffer = "";
        return out;
      }
    }
    if (final && buffer.trim()) {
      const delta = parseEvent(buffer);
      if (delta) out.push(delta);
      buffer = "";
    }
    return out;
  }
  return {
    push(chunk) {
      if (done) return [];
      buffer += chunk.replace(/\r/g, "");
      return drain(false);
    },
    flush() {
      return done ? [] : drain(true);
    }
  };
}
function collectSseResult(raw, extractCompleted) {
  let completedPayload;
  let errorMessage2;
  const parser = createBaseSseDeltaParser(extractCompleted, {
    onCompleted: (p) => {
      completedPayload = p;
    },
    onError: (msg) => {
      errorMessage2 = msg;
    }
  });
  const chunks = [...parser.push(raw), ...parser.flush()];
  return {
    text: chunks.join(""),
    completedPayload,
    errorMessage: errorMessage2
  };
}

// src/providers/adapters/azure.ts
var DEFAULT_AZURE_API_VERSION = "2024-10-21";
function isAzure(preset2) {
  return preset2.protocol === "azure";
}
function azureChatUrl(baseUrl, apiVersion = DEFAULT_AZURE_API_VERSION) {
  const base = baseUrl.replace(/\/+$/, "");
  const sep = base.includes("?") ? "&" : "?";
  return `${base}/chat/completions${sep}api-version=${encodeURIComponent(apiVersion)}`;
}
function azureHeaders(apiKey) {
  return {
    "Content-Type": "application/json",
    "api-key": apiKey
  };
}

// src/providers/adapters/openai.ts
var LlmHttpError = class extends Error {
  status;
  detail;
  constructor(status, message, detail = "") {
    super(message);
    this.name = "LlmHttpError";
    this.status = status;
    this.detail = detail;
  }
};
function joinUrl(base, path) {
  const b = base.replace(/\/+$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${b}${p}`;
}
function normalizeApiBase(baseUrl) {
  const trimmed = (baseUrl || "").trim().replace(/\/+$/, "");
  return trimmed.replace(/\/(?:chat\/completions|completions|responses)$/i, "");
}
function isResponsesEndpoint(baseUrl) {
  return /\/responses\/?$/i.test((baseUrl || "").trim());
}
function chatCompletionsUrl(preset2, baseUrl = preset2.baseUrl) {
  if (isAzure(preset2)) return azureChatUrl(baseUrl);
  if (isResponsesEndpoint(baseUrl)) return baseUrl.trim().replace(/\/+$/, "");
  return joinUrl(normalizeApiBase(baseUrl), "/chat/completions");
}
function modelsUrl(preset2, baseUrl = preset2.baseUrl) {
  if (isAzure(preset2)) return joinUrl(normalizeApiBase(baseUrl), "/models");
  return joinUrl(normalizeApiBase(baseUrl), preset2.modelsPath);
}
function headersFor(preset2, apiKey) {
  if (isAzure(preset2)) return azureHeaders(apiKey);
  if (preset2.auth === "api-key") return { "Content-Type": "application/json", "api-key": apiKey };
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`
  };
}
function buildChatRequest(request, fetchImpl) {
  const { preset: preset2, model, messages, temperature, maxTokens, signal } = request;
  const quirk = quirksFor(preset2.id);
  const thinking = request.thinking === null ? null : request.thinking ?? "off";
  const flags = request;
  const omitTemp = Boolean(flags.omitTemperature);
  const omitMaxTokens = Boolean(flags.omitMaxTokens);
  const omitInstructions = Boolean(flags.omitInstructions);
  const prepared = prepareMessages(messages, preset2);
  let body;
  if (isResponsesEndpoint(preset2.baseUrl)) {
    const instructions = prepared.filter((m) => m.role === "system").map((m) => m.content).join("\n\n").trim();
    const input = prepared.filter((m) => m.role !== "system").map((m) => ({ role: m.role, content: m.content }));
    if (omitInstructions && instructions) {
      if (input.length > 0 && input[0]?.role === "user") {
        input[0] = { role: "user", content: `${instructions}

${input[0].content}` };
      } else {
        input.unshift({ role: "user", content: instructions });
      }
    }
    body = {
      model,
      input: input.length > 0 ? input : [{ role: "user", content: "" }],
      stream: false
    };
    if (!omitMaxTokens) body["max_output_tokens"] = Math.max(16, Math.floor(maxTokens));
    if (instructions && !omitInstructions) body["instructions"] = instructions;
    if (!omitTemp) body["temperature"] = temperature;
    if (request.jsonMode) {
      body["text"] = { format: { type: "json_object" } };
    }
    if (thinking === "low" || thinking === "high") {
      body["reasoning"] = { effort: thinking };
    }
  } else {
    body = {
      model,
      messages: prepared,
      stream: false
    };
    if (!omitTemp) body["temperature"] = temperature;
    body[quirk.maxTokensField] = Math.max(1, Math.floor(maxTokens));
    if (thinking !== null) applyThinkingPolicy(body, preset2, thinking);
    if (request.jsonMode && !isAzure(preset2)) {
      body["response_format"] = { type: "json_object" };
    }
  }
  return {
    url: chatCompletionsUrl(preset2),
    init: {
      method: "POST",
      headers: headersFor(preset2, request.apiKey),
      body: JSON.stringify(body),
      signal
    },
    fetchImpl: fetchImpl ?? ((url, init) => fetch(url, init))
  };
}
function unwrapResponseObject(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const obj = data;
  if (obj["choices"] !== void 0 || obj["output_text"] !== void 0 || obj["output"] !== void 0) {
    return obj;
  }
  const nestedResp = obj["response"];
  if (nestedResp && typeof nestedResp === "object" && !Array.isArray(nestedResp)) {
    return nestedResp;
  }
  const nestedData = obj["data"];
  if (nestedData && typeof nestedData === "object" && !Array.isArray(nestedData)) {
    const d = nestedData;
    if (d["choices"] !== void 0 || d["output_text"] !== void 0 || d["output"] !== void 0) {
      return d;
    }
  }
  return obj;
}
function extractPartText(part) {
  if (typeof part === "string") return part;
  if (!part || typeof part !== "object") return "";
  const p = part;
  if (typeof p["text"] === "string") return p["text"];
  if (p["text"] && typeof p["text"] === "object") {
    const val = p["text"]["value"];
    if (typeof val === "string") return val;
  }
  if (typeof p["output_text"] === "string") return p["output_text"];
  if (typeof p["value"] === "string") return p["value"];
  if (typeof p["refusal"] === "string") return p["refusal"];
  return "";
}
function extractIncompleteReason(data) {
  const obj = unwrapResponseObject(data);
  if (obj?.["status"] !== "incomplete") return void 0;
  const details = obj["incomplete_details"];
  if (!details || typeof details !== "object") return "incomplete";
  const reason = details["reason"];
  return typeof reason === "string" ? reason : "incomplete";
}
function extractFinishReason(data) {
  const obj = unwrapResponseObject(data);
  const choices = obj?.["choices"];
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0];
    const reason = first["finish_reason"];
    return typeof reason === "string" ? reason : void 0;
  }
  const status = obj?.["status"];
  if (status === "incomplete") {
    return extractIncompleteReason(obj) === "max_output_tokens" ? "length" : "incomplete";
  }
  if (status === "completed") return "stop";
  return void 0;
}
function extractText(data) {
  const obj = unwrapResponseObject(data);
  if (!obj) return "";
  const choices = obj["choices"];
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0];
    const message = first["message"];
    const content = message?.["content"];
    if (typeof content === "string") return content;
    if (Array.isArray(content)) {
      return content.map(extractPartText).join("");
    }
    if (typeof first["text"] === "string") return first["text"];
    return "";
  }
  if (typeof obj["output_text"] === "string" && obj["output_text"].length > 0) {
    return obj["output_text"];
  }
  const output = obj["output"];
  if (typeof output === "string") return output;
  if (Array.isArray(output)) {
    const parts = [];
    for (const item of output) {
      if (!item || typeof item !== "object") continue;
      const o = item;
      if (o["type"] === "reasoning") continue;
      const content = o["content"];
      if (typeof content === "string") {
        parts.push(content);
      } else if (Array.isArray(content)) {
        for (const part of content) {
          parts.push(extractPartText(part));
        }
      } else if (o["type"] === "output_text" || o["type"] === "text" || o["type"] === "message") {
        parts.push(extractPartText(o));
      }
    }
    return parts.join("");
  }
  const msg = obj["message"];
  if (msg && typeof msg === "object") {
    const c = msg["content"];
    if (typeof c === "string") return c;
    if (Array.isArray(c)) return c.map(extractPartText).join("");
  }
  return "";
}
function extractReasoningText(data) {
  const obj = unwrapResponseObject(data);
  if (!obj) return void 0;
  const choices = obj["choices"];
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0];
    const message = first["message"];
    const r = message?.["reasoning_content"];
    if (typeof r === "string" && r.trim()) return r;
  }
  const output = obj["output"];
  if (Array.isArray(output)) {
    const parts = [];
    for (const item of output) {
      if (!item || typeof item !== "object") continue;
      const o = item;
      if (o["type"] !== "reasoning") continue;
      if (Array.isArray(o["summary"])) {
        for (const s of o["summary"]) parts.push(extractPartText(s));
      }
      if (Array.isArray(o["content"])) {
        for (const c of o["content"]) parts.push(extractPartText(c));
      }
    }
    const joined = parts.join("\n").trim();
    if (joined) return joined;
  }
  return void 0;
}
function extractUsage(data) {
  const usage = unwrapResponseObject(data)?.["usage"];
  if (!usage || typeof usage !== "object") return void 0;
  const u = usage;
  const num = (v) => typeof v === "number" ? v : void 0;
  return {
    promptTokens: num(u["prompt_tokens"]) ?? num(u["input_tokens"]),
    completionTokens: num(u["completion_tokens"]) ?? num(u["output_tokens"]),
    totalTokens: num(u["total_tokens"])
  };
}
function describeHttpError(status, rawBody) {
  const snippet = rawBody.replace(/\s+/g, " ").slice(0, 180);
  switch (status) {
    case 400:
      return `\u8BF7\u6C42\u88AB\u62D2\u7EDD\uFF08400\uFF09\uFF1A\u6A21\u578B\u540D\u53EF\u80FD\u4E0D\u5BF9\uFF0C\u6216\u8BE5\u6A21\u578B\u4E0D\u652F\u6301\u6B64\u53C2\u6570\u3002${snippet}`;
    case 401:
      return "Key \u65E0\u6548\u6216\u5DF2\u8FC7\u671F\uFF08401\uFF09";
    case 402:
      return "\u4F59\u989D\u4E0D\u8DB3\uFF08402\uFF09\uFF0C\u8BF7\u5230\u4F9B\u5E94\u5546\u540E\u53F0\u5145\u503C";
    case 403:
      return `\u65E0\u6743\u9650\uFF08403\uFF09\uFF1A\u53EF\u80FD\u662F\u533A\u57DF\u9650\u5236\u3001\u672A\u5F00\u901A\u8BE5\u6A21\u578B\uFF0C\u6216\u88AB\u98CE\u63A7\u62E6\u622A\u3002${snippet}`;
    case 404:
      return `\u7AEF\u70B9\u6216\u6A21\u578B\u4E0D\u5B58\u5728\uFF08404\uFF09\uFF0C\u8BF7\u68C0\u67E5 base URL \u4E0E\u6A21\u578B\u540D\u3002${snippet}`;
    case 413:
      return "\u8BF7\u6C42\u4F53\u8FC7\u5927\uFF08413\uFF09\uFF0C\u8BF7\u628A\u9884\u7B97\u6863\u4F4D\u8C03\u4F4E";
    case 429:
      return "\u89E6\u53D1\u9650\u6D41\uFF08429\uFF09\uFF0C\u7A0D\u540E\u91CD\u8BD5\u6216\u964D\u4F4E\u9891\u7387";
    default:
      if (status >= 500) return `\u4F9B\u5E94\u5546\u670D\u52A1\u5F02\u5E38\uFF08${status}\uFF09\uFF0C\u7A0D\u540E\u91CD\u8BD5`;
      return `HTTP ${status}\uFF1A${snippet}`;
  }
}
var DEFAULT_LLM_TIMEOUT_MS = 18e4;
function composeSignal(signal, deadline) {
  if (!signal) return deadline;
  return typeof AbortSignal.any === "function" ? AbortSignal.any([signal, deadline]) : deadline;
}
function guardWithDeadline(run, timeoutMs, onTimeout, fail) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      onTimeout();
      reject(fail());
    }, timeoutMs);
    run().then(
      (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}
function isAbortError(err) {
  return err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError");
}
async function sendChat(request, fetchImpl, opts = {}) {
  const timeoutMs = opts.timeoutMs && opts.timeoutMs > 0 ? opts.timeoutMs : DEFAULT_LLM_TIMEOUT_MS;
  const deadline = new AbortController();
  let activeReq = { ...request, signal: composeSignal(request.signal, deadline.signal) };
  const startedAt = Date.now();
  const fail = () => new LlmHttpError(
    0,
    request.signal?.aborted ? "\u5DF2\u53D6\u6D88" : `\u6A21\u578B\u8BF7\u6C42\u8D85\u65F6\uFF08${Math.round(timeoutMs / 1e3)} \u79D2\u5185\u6CA1\u8BFB\u5B8C\u54CD\u5E94\uFF09`,
    ""
  );
  const executeOnce = async (req, forceStream = false) => {
    const built = buildChatRequest(req, fetchImpl);
    let init = built.init;
    if (forceStream) {
      try {
        const bodyObj = JSON.parse(String(built.init.body ?? "{}"));
        bodyObj["stream"] = true;
        init = { ...built.init, body: JSON.stringify(bodyObj) };
      } catch {
      }
    }
    try {
      return await guardWithDeadline(
        async () => {
          const r = await built.fetchImpl(built.url, init);
          const t = await r.text();
          return { resp: r, text: t };
        },
        timeoutMs,
        () => {
          try {
            deadline.abort();
          } catch {
          }
        },
        fail
      );
    } catch (err) {
      if (deadline.signal.aborted) throw fail();
      if (isAbortError(err)) {
        throw new LlmHttpError(
          0,
          request.signal?.aborted ? "\u5DF2\u53D6\u6D88" : "\u8BF7\u6C42\u88AB\u4E2D\u65AD\uFF08\u53EF\u80FD\u662F\u6D4F\u89C8\u5668\u56DE\u6536\u4E86\u540E\u53F0\u3001\u7F51\u7EDC\u65AD\u5F00\u6216\u4F9B\u5E94\u5546\u4E3B\u52A8\u65AD\u5F00\uFF09",
          ""
        );
      }
      throw err;
    }
  };
  const parsePayload = (r, rawText) => {
    const contentType = (r.headers.get("content-type") || "").toLowerCase();
    const isSseHeader = contentType.includes("text/event-stream");
    const looksLikeSse = /^(?:event:|data:|:\s)/m.test(rawText.trimStart());
    if (isSseHeader) {
      const sse = collectSseResult(rawText, extractText);
      if (!sse.text.trim() && sse.errorMessage) {
        throw new LlmHttpError(200, sse.errorMessage, rawText.slice(0, 200));
      }
      return { text: sse.text, data: sse.completedPayload ?? null, fromSse: true };
    }
    try {
      const parsed2 = JSON.parse(rawText);
      return { text: extractText(parsed2), data: parsed2, fromSse: false };
    } catch {
      if (looksLikeSse) {
        const sse = collectSseResult(rawText, extractText);
        if (!sse.text.trim() && sse.errorMessage) {
          throw new LlmHttpError(200, sse.errorMessage, rawText.slice(0, 200));
        }
        return { text: sse.text, data: sse.completedPayload ?? null, fromSse: true };
      }
      throw new LlmHttpError(200, "\u8FD4\u56DE\u5185\u5BB9\u4E0D\u662F\u5408\u6CD5 JSON", rawText.slice(0, 200));
    }
  };
  let { resp, text } = await executeOnce(activeReq, false);
  let latencyMs = Date.now() - startedAt;
  let usedStream = false;
  const isResponses = isResponsesEndpoint(request.preset.baseUrl);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (resp.ok || resp.status !== 400 && resp.status !== 422) break;
    const reqFlags = activeReq;
    const curLevel = activeReq.thinking === null ? null : activeReq.thinking ?? "off";
    const hasThinking = curLevel !== null && Object.keys(thinkingParams(activeReq.preset, curLevel)).length > 0 || isResponses && (curLevel === "low" || curLevel === "high");
    const hasJsonMode = Boolean(activeReq.jsonMode);
    const badTemp = !reqFlags.omitTemperature && /temperature/i.test(text);
    const badMaxTokens = isResponses && !reqFlags.omitMaxTokens && /max_output_tokens|max_tokens/i.test(text);
    const badInstructions = isResponses && !reqFlags.omitInstructions && /instructions/i.test(text);
    const needsStream = !usedStream && /stream/i.test(text);
    const badFormat = hasJsonMode && /(?:text\.format|response_format|json_object|\btext\b)/i.test(text);
    const badThinking = hasThinking && /(?:reasoning|thinking|enable_thinking)/i.test(text);
    const nextReq = { ...activeReq };
    let nextStream = usedStream;
    let changed = false;
    if (badTemp) {
      nextReq.omitTemperature = true;
      changed = true;
    }
    if (badMaxTokens) {
      nextReq.omitMaxTokens = true;
      changed = true;
    }
    if (badInstructions) {
      nextReq.omitInstructions = true;
      changed = true;
    }
    if (needsStream) {
      nextStream = true;
      changed = true;
    }
    if (badFormat) {
      nextReq.jsonMode = false;
      changed = true;
    }
    if (badThinking) {
      nextReq.thinking = null;
      changed = true;
    }
    if (!changed && (hasThinking || hasJsonMode)) {
      if (hasThinking) nextReq.thinking = null;
      if (hasJsonMode) nextReq.jsonMode = false;
      changed = true;
    }
    if (!changed) break;
    activeReq = nextReq;
    usedStream = nextStream;
    const retried = await executeOnce(activeReq, usedStream);
    resp = retried.resp;
    text = retried.text;
    latencyMs = Date.now() - startedAt;
  }
  if (!resp.ok) {
    throw new LlmHttpError(resp.status, describeHttpError(resp.status, text), text);
  }
  let parsed = parsePayload(resp, text);
  if (!parsed.text.trim() && isResponses) {
    const incompleteReason = extractIncompleteReason(parsed.data);
    if (incompleteReason === "max_output_tokens" && activeReq.maxTokens < 2048) {
      activeReq = { ...activeReq, maxTokens: Math.max(2048, Math.floor(activeReq.maxTokens * 4)) };
      const retried = await executeOnce(activeReq, usedStream);
      latencyMs = Date.now() - startedAt;
      if (!retried.resp.ok) {
        throw new LlmHttpError(
          retried.resp.status,
          describeHttpError(retried.resp.status, retried.text),
          retried.text
        );
      }
      resp = retried.resp;
      text = retried.text;
      parsed = parsePayload(resp, text);
    }
    if (!parsed.text.trim() && extractIncompleteReason(parsed.data) === "max_output_tokens") {
      throw new LlmHttpError(
        200,
        "\u6A21\u578B\u5728\u601D\u8003\u9636\u6BB5\u8017\u5C3D\u4E86\u8F93\u51FA\u989D\u5EA6\uFF08max_output_tokens\uFF09\uFF0C\u672A\u751F\u6210\u6B63\u6587\uFF1B\u8BF7\u8C03\u9AD8\u9884\u7B97\u6863\u4F4D\u6216\u5173\u95ED\u6DF1\u5EA6\u601D\u8003",
        text.slice(0, 200)
      );
    }
    if (!parsed.text.trim() && !usedStream && !parsed.fromSse) {
      usedStream = true;
      const retried = await executeOnce(activeReq, true);
      latencyMs = Date.now() - startedAt;
      if (retried.resp.ok) {
        const streamParsed = parsePayload(retried.resp, retried.text);
        if (streamParsed.text.trim()) {
          resp = retried.resp;
          text = retried.text;
          parsed = streamParsed;
        }
      }
    }
  }
  let out = parsed.text;
  const reasoning = extractReasoningText(parsed.data);
  if (!out.trim() && reasoning) {
    out = reasoning;
  }
  if (!out.trim()) {
    throw new LlmHttpError(200, "\u6A21\u578B\u8FD4\u56DE\u4E86\u7A7A\u5185\u5BB9", text.slice(0, 200));
  }
  return {
    text: out,
    usage: extractUsage(parsed.data),
    latencyMs,
    finishReason: extractFinishReason(parsed.data),
    reasoning
  };
}

// src/providers/discovery.ts
var NON_CHAT = /embed|tts|whisper|moderation|dall-?e|rerank|speech|transcri|ocr|audio|image-gen|flux|stable-diffusion/i;
function chatRank(id) {
  const s = id.toLowerCase();
  if (/(chat|instruct|turbo)/.test(s)) return 0;
  if (/(flash|mini|plus|pro|max|large|medium|small)/.test(s)) return 1;
  return 2;
}
function parseModelList(payload) {
  const raw = Array.isArray(payload) ? payload : (() => {
    const obj = payload;
    for (const key of ["data", "models", "items"]) {
      const v = obj?.[key];
      if (Array.isArray(v)) return v;
    }
    return [];
  })();
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of raw) {
    let id;
    let ownedBy;
    if (typeof item === "string") id = item;
    else if (item && typeof item === "object") {
      const o = item;
      const candidate = o["id"] ?? o["model"] ?? o["name"];
      if (typeof candidate === "string") id = candidate;
      if (typeof o["owned_by"] === "string") ownedBy = o["owned_by"];
    }
    if (!id || seen.has(id)) continue;
    seen.add(id);
    if (NON_CHAT.test(id)) continue;
    out.push({ id, ownedBy });
  }
  out.sort((a, b) => {
    const r = chatRank(a.id) - chatRank(b.id);
    return r !== 0 ? r : a.id.localeCompare(b.id);
  });
  return out;
}
async function discoverModels(preset2, apiKey, fetchImpl, baseUrl = preset2.baseUrl) {
  const doFetch = fetchImpl ?? ((url2, init) => fetch(url2, init));
  const url = modelsUrl(preset2, baseUrl);
  const resp = await doFetch(url, { method: "GET", headers: headersFor(preset2, apiKey) });
  const text = await resp.text();
  if (resp.status === 404) return [];
  if (!resp.ok) {
    throw new LlmHttpError(resp.status, describeHttpError(resp.status, text), text);
  }
  try {
    return parseModelList(JSON.parse(text));
  } catch {
    return [];
  }
}

// src/providers/connection-test.ts
async function testConnection(opts) {
  const { preset: preset2, apiKey, model } = opts;
  const effective = opts.baseUrl ? { ...preset2, baseUrl: opts.baseUrl } : preset2;
  const startedAt = Date.now();
  let models = [];
  let modelsError = null;
  try {
    models = await discoverModels(effective, apiKey, opts.fetchImpl, effective.baseUrl);
  } catch (err) {
    modelsError = err;
  }
  if (models.length > 0) {
    const ids = models.map((m) => m.id);
    const latencyMs = Date.now() - startedAt;
    if (model && !ids.includes(model)) {
      const suggestions = ids.slice(0, 5).join(" / ");
      return {
        ok: false,
        via: "models",
        status: 200,
        latencyMs,
        message: `Key \u6709\u6548\uFF0C\u4F46\u6A21\u578B\u300C${model}\u300D\u4E0D\u5728\u5217\u8868\u91CC\u3002\u53EF\u7528\u793A\u4F8B\uFF1A${suggestions}`,
        models: ids
      };
    }
    if (!(isResponsesEndpoint(effective.baseUrl) && model)) {
      return {
        ok: true,
        via: "models",
        status: 200,
        latencyMs,
        message: `Key \u6709\u6548\uFF0C\u53D1\u73B0 ${ids.length} \u4E2A\u53EF\u7528\u6A21\u578B`,
        models: ids
      };
    }
  }
  if (modelsError instanceof LlmHttpError) {
    return {
      ok: false,
      via: "models",
      status: modelsError.status,
      latencyMs: Date.now() - startedAt,
      message: modelsError.message,
      models: []
    };
  }
  const isResponses = isResponsesEndpoint(effective.baseUrl);
  try {
    const resp = await sendChat(
      {
        preset: effective,
        apiKey,
        model,
        messages: [{ role: "user", content: "ping" }],
        temperature: 0,
        maxTokens: isResponses ? 1024 : 1
      },
      opts.fetchImpl
    );
    return {
      ok: true,
      via: "chat",
      status: 200,
      latencyMs: resp.latencyMs,
      message: "\u6700\u5C0F\u8BF7\u6C42\u6210\u529F\uFF0C\u8FDE\u63A5\u53EF\u7528",
      models: []
    };
  } catch (err) {
    if (err instanceof LlmHttpError) {
      const snippet = err.detail ? err.detail.replace(/\s+/g, " ").trim().slice(0, 120) : "";
      const msg = err.status === 200 && snippet && !err.message.includes(snippet) ? `${err.message}\uFF08\u8FD4\u56DE\u7247\u6BB5\uFF1A${snippet}\uFF09` : err.message;
      return {
        ok: false,
        via: "chat",
        status: err.status,
        latencyMs: Date.now() - startedAt,
        message: msg,
        models: []
      };
    }
    return {
      ok: false,
      via: "chat",
      status: 0,
      latencyMs: Date.now() - startedAt,
      message: `\u8BF7\u6C42\u5931\u8D25\uFF1A${String(err)}`,
      models: []
    };
  }
}

// src/background/history.ts
var DB_NAME = "douban-ai-analyzer";
var DB_VERSION = 1;
var STORE = "history";
function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "topicId" });
        store.createIndex("analyzedAt", "analyzedAt");
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("\u6253\u5F00 IndexedDB \u5931\u8D25"));
  });
}
function tx(db, mode, run) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = run(transaction.objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB \u64CD\u4F5C\u5931\u8D25"));
  });
}
var IdbHistoryStore = class {
  dbPromise = null;
  db() {
    this.dbPromise ??= openDb();
    return this.dbPromise;
  }
  async put(entry) {
    const db = await this.db();
    await tx(db, "readwrite", (store) => store.put(entry));
  }
  async get(topicId) {
    const db = await this.db();
    const found = await tx(db, "readonly", (store) => store.get(topicId));
    return found ?? null;
  }
  async list(limit = 50) {
    const db = await this.db();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, "readonly");
      const store = transaction.objectStore(STORE);
      if (store.indexNames.contains("analyzedAt")) {
        const out = [];
        const req2 = store.index("analyzedAt").openCursor(null, "prev");
        req2.onsuccess = () => {
          const cursor = req2.result;
          if (!cursor || out.length >= limit) {
            resolve(out);
            return;
          }
          out.push(cursor.value);
          cursor.continue();
        };
        req2.onerror = () => reject(req2.error ?? new Error("\u8BFB\u53D6 IndexedDB \u6E38\u6807\u5931\u8D25"));
        return;
      }
      const req = store.getAll();
      req.onsuccess = () => {
        const all = req.result ?? [];
        resolve(all.sort((a, b) => b.analyzedAt - a.analyzedAt).slice(0, limit));
      };
      req.onerror = () => reject(req.error ?? new Error("\u8BFB\u53D6 IndexedDB \u5931\u8D25"));
    });
  }
  async remove(topicId) {
    const db = await this.db();
    await tx(db, "readwrite", (store) => store.delete(topicId));
  }
  async clear() {
    const db = await this.db();
    await tx(db, "readwrite", (store) => store.clear());
  }
  async count() {
    const db = await this.db();
    return tx(db, "readonly", (store) => store.count());
  }
};

// src/lexicon/store.ts
var STORAGE_KEY = "lexicons";
function chromeLexiconStore(storage2) {
  const read = async () => {
    const raw = await storage2.get([STORAGE_KEY]);
    const map = raw[STORAGE_KEY];
    return map && typeof map === "object" ? map : {};
  };
  return {
    async get(groupId) {
      const map = await read();
      return map[groupId] ?? null;
    },
    async list() {
      const map = await read();
      return Object.values(map).sort((a, b) => b.updatedAt - a.updatedAt);
    },
    async save(lexicon) {
      const map = await read();
      map[lexicon.groupId] = { ...lexicon, updatedAt: Date.now() };
      await storage2.set({ [STORAGE_KEY]: map });
    },
    async remove(groupId) {
      const map = await read();
      delete map[groupId];
      await storage2.set({ [STORAGE_KEY]: map });
    }
  };
}
function emptyLexicon(groupId, groupName) {
  return { groupId, groupName, entries: [], pending: {}, updatedAt: Date.now() };
}
function confirmedEntries(l) {
  return l.entries.filter((e) => e.status === "confirmed" && !e.archived);
}
function findAliasOwner(l, term) {
  for (const e of l.entries) {
    if (e.archived) continue;
    if (e.canonical === term) return e.canonical;
    if (e.aliases.includes(term)) return e.canonical;
  }
  return null;
}
function now() {
  return Date.now();
}
function dedupe(list) {
  return [...new Set(list.filter((x) => x && x.trim()))];
}
function addManualEntry(l, canonical, aliases, options = {}) {
  const kind = options.kind ?? "person";
  const name = canonical.trim();
  if (!name) return l;
  const rest = dedupe(aliases.map((a) => a.trim())).filter((a) => a !== name);
  const existing = l.entries.find((e) => e.canonical === name && !e.archived);
  if (existing) {
    return {
      ...l,
      entries: l.entries.map(
        (e) => e === existing ? {
          ...e,
          aliases: dedupe([...e.aliases, ...rest]),
          status: "confirmed",
          archived: false,
          source: e.source === "ai" ? "manual" : e.source,
          updatedAt: now()
        } : e
      ),
      updatedAt: now()
    };
  }
  return {
    ...l,
    entries: [
      ...l.entries,
      {
        canonical: name,
        aliases: rest,
        kind,
        meaning: options.meaning,
        source: "manual",
        status: "confirmed",
        archived: false,
        usedIn: 0,
        createdAt: now(),
        updatedAt: now()
      }
    ],
    updatedAt: now()
  };
}
function addSuggestedGroups(l, groups, evidence, source = "ai") {
  let entries = [...l.entries];
  for (const g of groups) {
    const canonical = g.canonical.trim();
    if (!canonical) continue;
    const aliases = dedupe(g.aliases.map((a) => a.trim())).filter((a) => a !== canonical);
    if (aliases.length === 0) continue;
    const confirmed = entries.find((e) => e.canonical === canonical && e.status === "confirmed");
    if (confirmed) {
      entries = entries.map(
        (e) => e === confirmed ? { ...e, aliases: dedupe([...e.aliases, ...aliases]) } : e
      );
      continue;
    }
    const existing = entries.find((e) => e.canonical === canonical && e.status === "suggested");
    if (existing) {
      entries = entries.map(
        (e) => e === existing ? { ...e, aliases: dedupe([...e.aliases, ...aliases]), updatedAt: now() } : e
      );
      continue;
    }
    if (evidence) {
      const inEvidence = evidence[canonical] !== void 0 || aliases.some((a) => evidence[a] !== void 0);
      if (!inEvidence) continue;
    }
    entries.push({
      canonical,
      aliases,
      kind: "person",
      source,
      status: "suggested",
      archived: false,
      usedIn: 0,
      createdAt: now(),
      updatedAt: now()
    });
  }
  return { ...l, entries, updatedAt: now() };
}
function confirmEntry(l, canonical) {
  const target = l.entries.find((e) => e.canonical === canonical);
  if (!target) return l;
  const terms = dedupe([target.canonical, ...target.aliases]);
  const losers = l.entries.filter(
    (e) => e !== target && !e.archived && e.status === "suggested" && e.aliases.some((a) => terms.includes(a))
  );
  const mergedAliases = dedupe([...target.aliases, ...losers.flatMap((e) => e.aliases)]);
  const removed = new Set(losers.map((e) => e.canonical));
  return {
    ...l,
    entries: l.entries.filter((e) => !removed.has(e.canonical) || e.canonical === canonical).map(
      (e) => e.canonical === canonical ? { ...e, aliases: mergedAliases, status: "confirmed", archived: false, updatedAt: now() } : e
    ),
    updatedAt: now()
  };
}
function deleteEntry(l, canonical) {
  return {
    ...l,
    entries: l.entries.filter((e) => e.canonical !== canonical),
    updatedAt: now()
  };
}
function archiveEntry(l, canonical, archived = true) {
  return {
    ...l,
    entries: l.entries.map(
      (e) => e.canonical === canonical ? { ...e, archived, updatedAt: now() } : e
    ),
    updatedAt: now()
  };
}
function setAliases(l, canonical, aliases) {
  return {
    ...l,
    entries: l.entries.map(
      (e) => e.canonical === canonical ? {
        ...e,
        aliases: dedupe(aliases.map((a) => a.trim())).filter((a) => a !== canonical),
        updatedAt: now()
      } : e
    ),
    updatedAt: now()
  };
}
function renameCanonical(l, from, to) {
  const name = to.trim();
  if (!name || from === name) return l;
  const source = l.entries.find((e) => e.canonical === from);
  if (!source) return l;
  const clash = l.entries.find((e) => e.canonical === name);
  if (clash) return mergeEntries(l, name, from);
  return {
    ...l,
    entries: l.entries.map((e) => e.canonical === from ? { ...e, canonical: name, updatedAt: now() } : e),
    updatedAt: now()
  };
}
function mergeEntries(l, keep, merge) {
  const a = l.entries.find((e) => e.canonical === keep);
  const b = l.entries.find((e) => e.canonical === merge);
  if (!a || !b || a === b) return l;
  const aliases = dedupe([...a.aliases, ...b.aliases, b.canonical]).filter((x) => x !== keep);
  return {
    ...l,
    entries: l.entries.filter((e) => e.canonical !== merge).map(
      (e) => e.canonical === keep ? {
        ...e,
        aliases,
        usedIn: e.usedIn + b.usedIn,
        // 只要有一边是人工确认，结果就算确认
        status: e.status === "confirmed" || b.status === "confirmed" ? "confirmed" : "suggested",
        updatedAt: now()
      } : e
    ),
    updatedAt: now()
  };
}
var MAX_PENDING_SAMPLES = 2;
var MAX_SAMPLE_CHARS = 60;
function cleanSamples(raw) {
  const out = [];
  for (const item of raw ?? []) {
    if (typeof item !== "string") continue;
    const text = item.trim().replace(/\s+/g, " ");
    if (!text) continue;
    const clipped = text.length > MAX_SAMPLE_CHARS ? text.slice(0, MAX_SAMPLE_CHARS) : text;
    if (out.includes(clipped)) continue;
    out.push(clipped);
    if (out.length >= MAX_PENDING_SAMPLES) break;
  }
  return out;
}
function accumulateEvidence(l, terms) {
  const pending = { ...l.pending };
  for (const { term, count, topicId, samples } of terms) {
    if (!term) continue;
    const current = pending[term] ?? { term, count: 0, topicIds: [] };
    const merged = cleanSamples([...current.samples ?? [], ...samples ?? []]);
    pending[term] = {
      term,
      count: current.count + count,
      topicIds: current.topicIds.includes(topicId) ? current.topicIds : [...current.topicIds, topicId].slice(-10),
      ...merged.length ? { samples: merged } : {}
    };
  }
  return { ...l, pending, updatedAt: now() };
}
var MAX_PENDING = 500;
function trimPending(l, max = MAX_PENDING) {
  const pairs = Object.entries(l.pending);
  if (pairs.length <= max) return l;
  const kept = pairs.sort((a, b) => b[1].count - a[1].count || b[1].topicIds.length - a[1].topicIds.length).slice(0, max);
  return { ...l, pending: Object.fromEntries(kept) };
}
var PROMOTE_MIN_TOPICS = 2;
var PROMOTE_MIN_COUNT = 5;
function promotedTerms(l) {
  return Object.values(l.pending).filter((p) => p.topicIds.length >= PROMOTE_MIN_TOPICS && p.count >= PROMOTE_MIN_COUNT).sort((a, b) => b.count - a.count);
}
function prunePending(l) {
  const pending = {};
  for (const [term, value] of Object.entries(l.pending)) {
    if (findAliasOwner(l, term)) continue;
    pending[term] = value;
  }
  return { ...l, pending };
}
function bumpUsage(l, canonicals) {
  if (canonicals.length === 0) return l;
  const set = new Set(canonicals);
  return {
    ...l,
    entries: l.entries.map((e) => set.has(e.canonical) ? { ...e, usedIn: e.usedIn + 1 } : e),
    updatedAt: now()
  };
}
function exportText(l) {
  return l.entries.filter((e) => !e.archived).map((e) => e.aliases.length ? `${e.canonical} = ${e.aliases.join("\u3001")}` : e.canonical).join("\n");
}
function importText(l, text) {
  let lexicon = l;
  let added = 0;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const [left, right = ""] = line.split(/[=＝]/);
    const canonical = (left ?? "").trim();
    if (!canonical) continue;
    const aliases = right.split(/[、,，\s]+/).map((x) => x.trim()).filter(Boolean);
    const before = lexicon.entries.length;
    lexicon = addManualEntry(lexicon, canonical, aliases);
    if (lexicon.entries.length > before) added += 1;
  }
  return { lexicon, added };
}
function isUnusedSeedDictionary(l, seeds) {
  if (!l.seededAt) return false;
  if (Object.keys(l.pending ?? {}).length > 0) return false;
  if (l.entries.length !== seeds.length) return false;
  const byCanonical = new Map(seeds.map((s) => [s.canonical, s]));
  return l.entries.every((e) => {
    if (e.status !== "confirmed" || e.archived || e.usedIn > 0) return false;
    const seed = byCanonical.get(e.canonical);
    if (!seed) return false;
    if (seed.kind !== e.kind) return false;
    if (seed.aliases.length !== e.aliases.length) return false;
    return seed.aliases.every((a) => e.aliases.includes(a));
  });
}
function applySeed(l, entries) {
  let lexicon = l;
  let added = 0;
  let skipped = 0;
  for (const seed of entries) {
    const exists = lexicon.entries.some((e) => e.canonical === seed.canonical && !e.archived);
    if (exists) {
      skipped += 1;
      continue;
    }
    const conflict = seed.aliases.some((a) => findAliasOwner(lexicon, a));
    if (conflict) {
      skipped += 1;
      continue;
    }
    lexicon = addManualEntry(lexicon, seed.canonical, seed.aliases, {
      kind: seed.kind,
      meaning: seed.meaning
    });
    added += 1;
  }
  return { lexicon: { ...lexicon, updatedAt: Date.now() }, added, skipped };
}
function copyLexiconEntries(target, source, mode = "merge") {
  const active = source.entries.filter((e) => !e.archived);
  if (mode === "replace") {
    const t = now();
    const cloned = active.map((e) => ({
      ...e,
      aliases: [...e.aliases],
      usedIn: 0,
      updatedAt: t
    }));
    return {
      lexicon: {
        ...target,
        entries: cloned,
        seededAt: target.seededAt ?? t,
        updatedAt: t
      },
      added: cloned.length,
      skipped: 0
    };
  }
  const seeds = active.filter((e) => e.status === "confirmed").map((e) => ({
    canonical: e.canonical,
    kind: e.kind,
    aliases: [...e.aliases],
    ...e.meaning ? { meaning: e.meaning } : {}
  }));
  const res = applySeed(target, seeds);
  return {
    ...res,
    lexicon: {
      ...res.lexicon,
      seededAt: target.seededAt ?? now()
    }
  };
}
var SNAPSHOT_KEY = "lexiconSnapshots";
var MAX_SNAPSHOTS_PER_GROUP = 8;
function cloneEntries(entries) {
  return entries.map((e) => ({ ...e, aliases: [...e.aliases] }));
}
function chromeLexiconSnapshotStore(storage2) {
  const readAll = async () => {
    const raw = await storage2.get([SNAPSHOT_KEY]);
    const map = raw[SNAPSHOT_KEY];
    return map && typeof map === "object" ? map : {};
  };
  return {
    async list(groupId) {
      const map = await readAll();
      return Array.isArray(map[groupId]) ? map[groupId] : [];
    },
    async push(groupId, lexicon, reason) {
      const map = await readAll();
      const prevList = Array.isArray(map[groupId]) ? map[groupId] : [];
      const entries = cloneEntries(lexicon.entries);
      const serialized = JSON.stringify(entries);
      if (prevList[0] && JSON.stringify(prevList[0].entries) === serialized) {
        return null;
      }
      const snap = {
        id: `snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        at: Date.now(),
        reason,
        count: entries.filter((e) => !e.archived).length,
        entries
      };
      map[groupId] = [snap, ...prevList].slice(0, MAX_SNAPSHOTS_PER_GROUP);
      await storage2.set({ [SNAPSHOT_KEY]: map });
      return snap;
    },
    async get(groupId, snapshotId) {
      const list = await this.list(groupId);
      if (list.length === 0) return null;
      if (!snapshotId) return list[0] ?? null;
      return list.find((s) => s.id === snapshotId) ?? null;
    }
  };
}

// src/lexicon/seed-cn.ts
var SEED_ENTRIES = [
  // ── 人 ──
  { canonical: "\u9648\u695A\u751F", kind: "person", aliases: ["ccs"], note: "\u4E0E zpc \u7C89\u4E1D\u4E92\u6495" },
  { canonical: "\u66FE\u6C9B\u6148", kind: "person", aliases: ["zpc"], note: "\u5531\u300A\u5F00\u59CB\u61C2\u4E86\u300B\u88AB\u8BA8\u8BBA" },
  { canonical: "\u8D75\u9732\u601D", kind: "person", aliases: ["zls"], note: "\u7528\u6237\u786E\u8BA4\uFF08\u6CE8\u610F\u4E0D\u662F\u5F20\u9753\u9896\uFF09" },
  { canonical: "\u767D\u5C0F\u7EAF", kind: "person", aliases: ["bxc"], note: "\u8282\u76EE\u91CC\u88AB\u526A\u7684\u90A3\u4F4D" },
  { canonical: "\u5218\u7AEF\u7AEF", kind: "person", aliases: ["ldd"], note: "ldd \u5531\u6597\u7834\u82CD\u7A79" },
  { canonical: "\u9EC4\u4E3D\u73B2", kind: "person", aliases: ["alin", "A-Lin"], note: "\u9986\u5DE1\u5973\u6B4C\u624B" },
  { canonical: "\u5BB9\u7956\u513F", kind: "person", aliases: ["rze"], note: "\u8282\u76EE\u91CC\u5938\u4EBA/\u65B9\u8A00\u6897" },
  { canonical: "\u90C1\u53EF\u552F", kind: "person", aliases: ["ykw"], note: "\u5531\u8FC7\u9752\u4E91\u5FD7 OST" },
  { canonical: "\u8C22\u5A1C", kind: "person", aliases: ["xn"], note: "\u5DE1\u6F14\u88AB\u70B9\u540D\u3001\u53D1\u8FC7\u957F\u6587" },
  { canonical: "\u6210\u6BC5", kind: "person", aliases: ["cy", "ee"], note: "cy/ee \u90FD\u6307\u4ED6" },
  { canonical: "\u9752\u7A1A", kind: "person", aliases: ["qz"], note: "\u9884\u544A\u7247\u51FA\u573A\uFF0C\u7528\u6237\u786E\u8BA4\u4E3A\u4EBA\u540D" },
  { canonical: "\u9A6C\u5929\u5B87", kind: "person", aliases: ["mty"], note: "\u539F\u751F\u5BB6\u5EAD\u90A3\u6BB5\u91C7\u8BBF" },
  { canonical: "\u865E\u4E66\u6B23", kind: "person", aliases: ["ysx"], note: "\u4E0E zls \u5E76\u5217\u8BA8\u8BBA" },
  { canonical: "\u9EC4\u5B50\u5F18\u51E1", kind: "person", aliases: ["123"], note: "hhyq \u76F8\u5173\u8BA8\u8BBA" },
  { canonical: "\u5389\u5A1C", kind: "person", aliases: ["\u5389"], note: "\u4E00\u5B57\u7B80\u5199\uFF0C\u7528\u6237\u786E\u8BA4\u5408\u5E76" },
  { canonical: "\u8BB8\u98DE", kind: "person", aliases: ["\u8BB8", "\u8BB8f"], note: "\u7B80\u5199\uFF0C\u7528\u6237\u786E\u8BA4\u5408\u5E76" },
  // emoji 代号（用户逐个确认）
  { canonical: "\u5468\u6DF1", kind: "person", aliases: ["\u{1F41F}"], note: "\u5C0F\u{1F41F}" },
  { canonical: "\u5218\u5B87\u5B81", kind: "person", aliases: ["\u{1F42D}", "\u{1F9B5}", "\u4E09\u963F\u54E5"], note: "\u4E09\u4E2A\u53EB\u6CD5\u6307\u540C\u4E00\u4EBA\uFF08\u7528\u6237\u9010\u4E2A\u786E\u8BA4\uFF09" },
  { canonical: "\u859B\u4E4B\u8C26", kind: "person", aliases: ["\u2744\uFE0F"], note: "\u2744\uFE0F\u7C89\u3001\u4E0E\u571F\u571F\u6253\u67B6" },
  { canonical: "\u5F20\u78A7\u6668", kind: "person", aliases: ["\u{1F48E}"], note: "\u4E0E ykw \u540C\u53E5\u51FA\u73B0" },
  { canonical: "\u9A6C\u5609\u797A", kind: "person", aliases: ["mjq"], note: "\u7B2C\u4E09\u6279\u786E\u8BA4" },
  { canonical: "\u738B\u4FCA\u51EF", kind: "person", aliases: ["wjk"], note: "\u7B2C\u4E09\u6279\u786E\u8BA4" },
  { canonical: "\u5F20\u6770", kind: "person", aliases: ["\u571F\u571F"], note: "\u2744\uFE0F\u548C\u571F\u571F\u6253\u67B6" },
  { canonical: "\u6C6A\u82CF\u6CF7", kind: "person", aliases: ["\u675C\u9E43"], note: "\u201Czxz\u4E5F\u662F\u675C\u9E43\u4E00\u679A\u201D\u6307\u7FFB\u5531/\u539F\u5531\u4E89\u8BAE" },
  { canonical: "\u738B\u4E00\u535A", kind: "person", aliases: ["\u8116\u5B50\u54E5"], note: "\u7B2C\u4E09\u6279\u786E\u8BA4" },
  { canonical: "\u738B\u8D6B\u91CE", kind: "person", aliases: ["\u74DC\u54E5"], note: "\u7B2C\u4E09\u6279\u786E\u8BA4" },
  { canonical: "\u76DB\u674E\u8C6A", kind: "person", aliases: ["\u5E72\u996D\u54E5"], note: "\u5C04\u51FB\u8FD0\u52A8\u5458" },
  { canonical: "\u8096\u6218", kind: "person", aliases: ["\u571F\u8C46", "\u{1F954}"], note: "\u201C\u4E09\u4E2A\u571F\u8C46\u7C89\u201D" },
  { canonical: "\u5468\u53EF\u53EF", kind: "person", aliases: ["\u53EF\u53EF"], note: "\u5468\u6DF1\u6240\u62E5\u6709\u7684 IP \u865A\u62DF\u89D2\u8272\uFF0C\u662F\u72EC\u7ACB\u5B9E\u4F53\uFF0C\u4E0D\u8981\u5E76\u5230\u5468\u6DF1" },
  // ── 节目 / 作品 ──
  { canonical: "\u4E2D\u56FD\u5531\u5C06", kind: "show", aliases: ["zgcj"], note: "\u5BFC\u5E08\u6709\u9F50\u8C6B" },
  { canonical: "\u97F3\u4E50\u6E90\u8BA1\u5212", kind: "show", aliases: ["\u6241\u8BA1\u5212", "\u7F18\u8BA1\u5212", "\u2B55"], note: "\u7528\u6237\u786E\u8BA4\u8FD9\u51E0\u4E2A\u90FD\u662F\u5B83" },
  { canonical: "\u540E\u4F1A\u53CB\u671F", kind: "show", aliases: ["hhyq"], note: "\u7528\u6237\u786E\u8BA4" },
  { canonical: "\u58F0\u751F\u4E0D\u606F", kind: "show", aliases: ["yyyx"], note: "\u7528\u6237\u786E\u8BA4\uFF08\u4FEE\u97F3\u88AB\u5410\u69FD\uFF09" },
  // ── 圈内黑话（只释义） ──
  { canonical: "\u5C0F\u7EA2\u4E66", kind: "jargon", aliases: ["xhs", "\u{1F360}"], meaning: "\u5C0F\u7EA2\u4E66" },
  { canonical: "\u8292\u679C\u53F0", kind: "jargon", aliases: ["\u{1F96D}"], meaning: "\u8292\u679C\u53F0\uFF08\u6E56\u5357\u536B\u89C6\uFF09" },
  { canonical: "\u6F14\u5531\u4F1A", kind: "jargon", aliases: ["ych"], meaning: "\u6F14\u5531\u4F1A" },
  { canonical: "IP", kind: "jargon", aliases: ["ip"], meaning: "IP\uFF0F\u4F5C\u54C1\u6216\u9009\u9898" },
  { canonical: "\u803D\u7F8E", kind: "jargon", aliases: ["BL"], meaning: "BL\uFF0F\u803D\u7F8E" },
  { canonical: "\u4EBA\u5DE5\u667A\u80FD", kind: "jargon", aliases: ["AI"], meaning: "AI\uFF08\u5E38\u89C1\u201C\u6EE5\u7528AI\u201D\u8BED\u5883\uFF09" },
  { canonical: "\u5FAE\u535A", kind: "jargon", aliases: ["wb"], meaning: "\u5FAE\u535A" },
  { canonical: "\u70ED\u641C", kind: "jargon", aliases: ["rs"], meaning: "\u5FAE\u535A\u70ED\u641C" },
  { canonical: "\u5F71\u89C6\u539F\u58F0", kind: "jargon", aliases: ["ost"], meaning: "\u5F71\u89C6\u5267/\u6E38\u620F\u539F\u58F0\u97F3\u4E50" },
  { canonical: "\u8425\u9500\u53F7", kind: "jargon", aliases: ["yxh"], meaning: "\u8425\u9500\u53F7" },
  { canonical: "\u8425\u9500", kind: "jargon", aliases: ["yx"], meaning: "\u8425\u9500\uFF08\u4E5F\u5E38\u89C1\u4E8E\u201C\u5927yx\u201D\uFF09" },
  { canonical: "\u7BA1\u7406\u5458", kind: "jargon", aliases: ["gly"], meaning: "\u5C0F\u7EC4\u7BA1\u7406\u5458" },
  { canonical: "\u8BC4\u8BBA\u533A", kind: "jargon", aliases: ["plq"], meaning: "\u8BC4\u8BBA\u533A" },
  { canonical: "\u7C89\u4E1D", kind: "jargon", aliases: ["fs"], meaning: "\u7C89\u4E1D" },
  { canonical: "\u914D\u5BF9", kind: "jargon", aliases: ["cp"], meaning: "CP/\u914D\u5BF9\uFF08\u4E0D\u7B49\u4E8E\u67D0\u4E2A\u4EBA\uFF09" },
  { canonical: "\u73AF\u5927\u9646", kind: "jargon", aliases: ["hdl"], meaning: "\u88AB\u8F6F\u5C01\u6740\u3001\u53EA\u80FD\u5728\u201C\u73AF\u5927\u9646\u201D\u8303\u56F4\u6D3B\u52A8\u7684\u827A\u4EBA\u7FA4\u4F53" },
  { canonical: "\u7535\u7ADE\u8D5B\u4E8B", kind: "jargon", aliases: ["KPL", "PEL", "pel"], meaning: "\u738B\u8005\u8363\u8000/\u548C\u5E73\u7CBE\u82F1\u804C\u4E1A\u8054\u8D5B" },
  { canonical: "\u4E50\u8BC4\u4EBA", kind: "jargon", aliases: ["ypr"], meaning: "\u4E50\u8BC4\u4EBA\uFF08\u7FA4\u4F53\uFF0C\u5E38\u6307\u4E0B\u573A\u5E26\u8282\u594F\u7684\u90A3\u6279\u8D26\u53F7\uFF09" }
];

// src/lexicon/presets.ts
var BUILTIN_SEED_PRESET_ID = "builtin-yinzong";
var BUILTIN_SEED_PRESETS = [
  {
    id: BUILTIN_SEED_PRESET_ID,
    name: "\u97F3\u7EFC\u5708\u9884\u8BBE",
    entries: SEED_ENTRIES,
    builtin: true
  }
];
function allSeedPresets(config) {
  return [...BUILTIN_SEED_PRESETS, ...config.seedPresets ?? []];
}
function findSeedPreset(config, presetId) {
  if (!presetId) return void 0;
  return allSeedPresets(config).find((p) => p.id === presetId);
}
function isYinzongGroupName(groupName) {
  return /我离不开音综/.test((groupName ?? "").trim());
}
function seedPresetForGroup(config, groupId, groupName) {
  const explicitId = config.groupSeedBindings?.[groupId];
  if (explicitId) return findSeedPreset(config, explicitId);
  if (isYinzongGroupName(groupName)) return findSeedPreset(config, BUILTIN_SEED_PRESET_ID);
  return void 0;
}
function presetEntriesFromLexicon(lex) {
  return (lex?.entries ?? []).filter((e) => e.status === "confirmed" && !e.archived).map((e) => ({
    canonical: e.canonical,
    kind: e.kind,
    aliases: [...e.aliases],
    ...e.meaning ? { meaning: e.meaning } : {}
  }));
}

// src/background/storage.ts
var DEFAULT_SETTINGS = {
  modeDetection: true,
  budget: "balanced",
  temperature: 0.2,
  maxTopics: 12,
  compressNoise: true,
  maskNicknames: true,
  contextWindowOverride: null,
  thinking: "off",
  resolveAliases: true,
  mapConcurrency: 4,
  llmTimeoutSec: 240,
  outputTokenCap: 0,
  segmentSize: "auto",
  stanceClustering: true,
  followupMaxFloors: 30,
  followupEnabled: true,
  // 0 = 不限：新手最怕的是"点一下不知道扣多少"，不是"被拦住"，所以默认不拦，只报数
  maxSpendCny: 0,
  priceInputPerM: null,
  priceOutputPerM: null
};
var DEFAULT_CONFIG = {
  schemaVersion: 2,
  providerId: "deepseek",
  baseUrl: "https://api.deepseek.com",
  model: "",
  protocol: "openai",
  auth: "bearer",
  keys: {},
  targets: [],
  seedPresets: [],
  groupSeedBindings: {},
  analysis: DEFAULT_SETTINGS,
  darkMode: false
};
function chromeStorage() {
  return {
    async get(keys) {
      return await chrome.storage.local.get(keys);
    },
    async set(items) {
      await chrome.storage.local.set(items);
    }
  };
}
var CONFIG_KEY = "configV2";
function normalizeBaseUrl(raw) {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  const stripped = trimmed.replace(/\/+$/, "").replace(/\/(?:chat\/completions|completions)$/i, "");
  try {
    const url = new URL(stripped);
    return `${url.protocol}//${url.host.toLowerCase()}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return stripped;
  }
}
function endpointKey(providerId, baseUrl) {
  if (providerId !== "custom") return providerId;
  const norm = normalizeBaseUrl(baseUrl);
  return norm ? `custom:${norm}` : "custom";
}
function targetLabel(providerId, baseUrl) {
  if (providerId !== "custom") return "";
  try {
    return new URL(baseUrl).host;
  } catch {
    return baseUrl;
  }
}
function normalizeTargets(partial) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  const push = (raw) => {
    if (!raw || typeof raw !== "object") return;
    const providerId = String(raw.providerId ?? "");
    if (!providerId) return;
    const baseUrl = providerId === "custom" ? normalizeBaseUrl(String(raw.baseUrl ?? "")) : String(raw.baseUrl ?? "");
    const model = String(raw.model ?? "");
    if (!model) return;
    const id = endpointKey(providerId, baseUrl);
    if (seen.has(id)) return;
    seen.add(id);
    out.push({
      id,
      providerId,
      label: String(raw.label ?? "") || targetLabel(providerId, baseUrl),
      baseUrl,
      model,
      lastUsedAt: Number(raw.lastUsedAt ?? 0) || 0
    });
  };
  for (const t of partial.targets ?? []) push(t);
  const activeId = endpointKey(String(partial.providerId ?? ""), String(partial.baseUrl ?? ""));
  if (!seen.has(activeId) && String(partial.model ?? "").trim()) {
    push({
      providerId: String(partial.providerId ?? ""),
      baseUrl: String(partial.baseUrl ?? ""),
      model: String(partial.model ?? ""),
      label: "",
      lastUsedAt: 0
    });
  }
  return out;
}
function findTarget(config, providerId, baseUrl) {
  const id = endpointKey(providerId, baseUrl);
  return (config.targets ?? []).find((t) => t.id === id);
}
function upsertTarget(targets, target) {
  const idx = targets.findIndex((t) => t.id === target.id);
  const next = [...targets];
  if (idx >= 0) next[idx] = { ...next[idx], ...target };
  else next.push(target);
  return next;
}
async function loadConfig(storage2 = chromeStorage()) {
  const raw = await storage2.get([CONFIG_KEY]);
  const stored = raw[CONFIG_KEY];
  if (!stored) return { ...DEFAULT_CONFIG, analysis: { ...DEFAULT_SETTINGS }, targets: [] };
  return mergeConfig(stored);
}
function isSeedEntry(value) {
  if (!value || typeof value !== "object") return false;
  const e = value;
  return typeof e.canonical === "string" && e.canonical.trim().length > 0 && (e.kind === "person" || e.kind === "show" || e.kind === "jargon") && Array.isArray(e.aliases) && e.aliases.every((a) => typeof a === "string");
}
function normalizeSeedPresets(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const p = item;
    const id = typeof p.id === "string" ? p.id.trim() : "";
    const name = typeof p.name === "string" ? p.name.trim() : "";
    if (!id || !name) continue;
    const entries = Array.isArray(p.entries) ? p.entries.filter(isSeedEntry) : [];
    const sourceGroupId = typeof p.sourceGroupId === "string" ? p.sourceGroupId.trim() : "";
    const sourceGroupName = typeof p.sourceGroupName === "string" ? p.sourceGroupName.trim() : "";
    out.push({
      id,
      name,
      entries,
      ...sourceGroupId ? { sourceGroupId } : {},
      ...sourceGroupName ? { sourceGroupName } : {}
    });
  }
  return out;
}
function normalizeSeedBindings(partial) {
  const out = {};
  const raw = partial.groupSeedBindings;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    for (const [groupId, presetId] of Object.entries(raw)) {
      if (typeof groupId === "string" && groupId && typeof presetId === "string" && presetId) {
        out[groupId] = presetId;
      }
    }
  }
  const legacy = partial.autoSeedGroups;
  if (Array.isArray(legacy)) {
    for (const groupId of legacy) {
      if (typeof groupId === "string" && groupId.trim() && !out[groupId.trim()]) {
        out[groupId.trim()] = BUILTIN_SEED_PRESET_ID;
      }
    }
  }
  return out;
}
function mergeConfig(partial) {
  const keys = { ...DEFAULT_CONFIG.keys, ...partial.keys ?? {} };
  if (partial.providerId === "custom") {
    const keyId = endpointKey("custom", String(partial.baseUrl ?? ""));
    if (keyId !== "custom" && keys["custom"] && !keys[keyId]) keys[keyId] = keys["custom"];
  }
  const merged = {
    ...DEFAULT_CONFIG,
    ...partial,
    schemaVersion: 2,
    keys,
    targets: [],
    seedPresets: normalizeSeedPresets(partial.seedPresets),
    groupSeedBindings: normalizeSeedBindings(partial),
    analysis: { ...DEFAULT_SETTINGS, ...partial.analysis ?? {} }
  };
  merged.targets = normalizeTargets({ ...merged, targets: partial.targets ?? [] });
  return merged;
}
async function saveConfig(patch, storage2 = chromeStorage()) {
  const current = await loadConfig(storage2);
  const analysis = patch.analysis ? { ...DEFAULT_SETTINGS, ...current.analysis, ...patch.analysis } : current.analysis;
  const next = mergeConfig({ ...current, ...patch, analysis });
  await storage2.set({ [CONFIG_KEY]: next });
  return next;
}
async function setApiKey(providerId, apiKey, storage2 = chromeStorage(), baseUrl = "") {
  const config = await loadConfig(storage2);
  const keys = { ...config.keys };
  const keyId = endpointKey(providerId, baseUrl);
  if (apiKey) keys[keyId] = apiKey;
  else delete keys[keyId];
  await storage2.set({ [CONFIG_KEY]: { ...config, keys } });
}
function migrateFromV1(raw) {
  const migratedKeys = [];
  const config = { ...DEFAULT_CONFIG, analysis: { ...DEFAULT_SETTINGS } };
  const provider = typeof raw.aiProvider === "string" ? raw.aiProvider : "";
  if (provider) {
    config.providerId = provider;
    migratedKeys.push("aiProvider");
  }
  const model = typeof raw.aiModel === "string" ? raw.aiModel : "";
  if (model) {
    config.model = model;
    migratedKeys.push("aiModel");
  }
  const keys = {};
  if (raw.providerKeys && typeof raw.providerKeys === "object") {
    for (const [k, v] of Object.entries(raw.providerKeys)) {
      if (typeof v === "string" && v) keys[k] = v;
    }
    migratedKeys.push("providerKeys");
  }
  if (typeof raw.aiApiKey === "string" && raw.aiApiKey && !keys[config.providerId]) {
    keys[config.providerId] = raw.aiApiKey;
    migratedKeys.push("aiApiKey");
  }
  config.keys = keys;
  if (typeof raw.darkMode === "boolean") {
    config.darkMode = raw.darkMode;
    migratedKeys.push("darkMode");
  }
  if (typeof raw.aiDeepMode === "boolean") {
    config.analysis.budget = raw.aiDeepMode ? "deep" : "balanced";
    migratedKeys.push("aiDeepMode");
  }
  const legacyHistoryCount = Array.isArray(raw.analysisHistory) ? raw.analysisHistory.length : 0;
  if (legacyHistoryCount > 0) migratedKeys.push("analysisHistory");
  return { config, migratedKeys, legacyHistoryCount };
}
function migrateHistoryEntry(entry) {
  if (!entry || typeof entry !== "object") return null;
  const e = entry;
  const topicId = String(e["topicId"] ?? e["topic_id"] ?? "");
  if (!topicId) return null;
  return {
    ...e,
    schemaVersion: 2,
    topicId,
    total: Number(e["totalComments"] ?? e["total"] ?? 0),
    lastCommentId: String(e["lastCommentId"] ?? ""),
    estimated: true
  };
}

// src/providers/stream.ts
function createSseDeltaParser() {
  return createBaseSseDeltaParser(extractText);
}
function composeSignals(a, b) {
  if (!a) return b ?? new AbortController().signal;
  if (!b) return a;
  const anyFn = AbortSignal.any;
  if (typeof anyFn === "function") return anyFn([a, b]);
  const c = new AbortController();
  const onAbort = () => c.abort();
  if (a.aborted || b.aborted) c.abort();
  a.addEventListener("abort", onAbort, { once: true });
  b.addEventListener("abort", onAbort, { once: true });
  return c.signal;
}
async function* streamChat(request, fetchImpl, opts = {}) {
  const built = buildChatRequest(request, fetchImpl);
  let body = {};
  try {
    body = JSON.parse(String(built.init.body ?? "{}"));
  } catch {
    body = {};
  }
  body["stream"] = true;
  const timeoutMs = opts.timeoutMs && opts.timeoutMs > 0 ? opts.timeoutMs : 24e4;
  const deadline = new AbortController();
  const timer = setTimeout(() => deadline.abort(), timeoutMs);
  const signal = composeSignals(request.signal, deadline.signal);
  const parser = createSseDeltaParser();
  try {
    const resp = await built.fetchImpl(built.url, {
      ...built.init,
      body: JSON.stringify(body),
      signal
    });
    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      throw new Error(describeHttpError(resp.status, text));
    }
    let yielded = 0;
    let rawFallback = "";
    const MAX_RAW_FALLBACK = 2e6;
    const emit = function* (deltas) {
      for (const delta of deltas) {
        if (!delta) continue;
        yielded += 1;
        rawFallback = "";
        yield delta;
      }
    };
    if (!resp.body) {
      const text = await resp.text();
      yield* emit(parser.push(text));
      yield* emit(parser.flush());
      if (yielded === 0 && text.trim()) {
        try {
          const parsed = extractText(JSON.parse(text));
          if (parsed) yield parsed;
        } catch {
        }
      }
      return;
    }
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (yielded === 0 && rawFallback.length < MAX_RAW_FALLBACK) {
          rawFallback += chunk;
        }
        yield* emit(parser.push(chunk));
      }
      const tail = decoder.decode();
      if (tail) {
        if (yielded === 0 && rawFallback.length < MAX_RAW_FALLBACK) {
          rawFallback += tail;
        }
        yield* emit(parser.push(tail));
      }
      yield* emit(parser.flush());
      if (yielded === 0 && rawFallback.trim()) {
        try {
          const parsed = extractText(JSON.parse(rawFallback));
          if (parsed) yield parsed;
        } catch {
        }
      }
    } finally {
      try {
        reader.releaseLock();
      } catch {
      }
    }
  } catch (err) {
    if (deadline.signal.aborted && !request.signal?.aborted) {
      throw new Error(`\u8FFD\u95EE\u8D85\u65F6\uFF08${Math.round(timeoutMs / 1e3)} \u79D2\u5185\u6CA1\u6709\u8BFB\u5B8C\uFF09`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// src/shared/text.ts
var ZERO_WIDTH = /[\u200b-\u200f\u202a-\u202e\ufeff]/g;
function normalizeText(raw) {
  if (!raw) return "";
  let s = raw.replace(/\r\n?/g, "\n").replace(ZERO_WIDTH, "");
  s = s.replace(/[ \t\u00a0\u3000]+/g, " ");
  s = s.split("\n").map((line) => line.trim()).join("\n");
  s = s.replace(/\n{3,}/g, "\n\n");
  return s.trim();
}
function charLength(s) {
  let n = 0;
  for (let i = 0; i < s.length; i += 1) {
    const code = s.charCodeAt(i);
    if (code >= 55296 && code <= 56319) i += 1;
    n += 1;
  }
  return n;
}
var QUOTE_NOISE = /[\s，。！？、；：""''《》〈〉…—·,.!?;:"'()（）\[\]【】{}<>~`｜|]/;
function matchQuoteInText(quote, text) {
  if (!quote || !text) return null;
  const cleaned = quote.trim().replace(/^[\s「『"'“”‘’《》]+|[\s」』"'“”‘’《》]+$/g, "").replace(/^[…—\-·]+|[……—\-·]+$/g, "").trim();
  if (!cleaned) return null;
  if (text.includes(cleaned)) return cleaned;
  const normChars = [];
  const indexMap = [];
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (QUOTE_NOISE.test(ch)) continue;
    normChars.push(ch);
    indexMap.push(i);
  }
  const normText = normChars.join("");
  const normQuote = [...cleaned].filter((ch) => !QUOTE_NOISE.test(ch)).join("");
  if (normQuote.length < 2) return null;
  const found = normText.indexOf(normQuote);
  if (found < 0) return null;
  const start = indexMap[found];
  const end = indexMap[found + normQuote.length - 1];
  if (start === void 0 || end === void 0) return null;
  return text.slice(start, end + 1);
}
function htmlToText(html) {
  if (!html) return "";
  let s = html.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|h[1-6])>/gi, "\n").replace(/<img[^>]*>/gi, "[\u56FE\u7247]").replace(/<[^>]+>/g, "");
  s = s.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  return normalizeText(s);
}
var NOISE_PATTERNS = [
  /^[\p{P}\p{S}\s]+$/u,
  /^\d{1,3}$/,
  /^6{3,}$/,
  /^[哈呵嘿嘻]{4,}$/,
  /^(.)\1{4,}$/u,
  /^(冲|顶|蹲|前排|打卡|沙发|板凳|地板|马克|mark)$/i,
  /^(助力|换楼|盖楼|互助)[\s\S]{0,10}$/
];
function isNoise(text) {
  const s = text.trim();
  if (!s) return true;
  return NOISE_PATTERNS.some((re) => re.test(s));
}
function isShort(text, threshold = 8) {
  return charLength(text.trim()) < threshold;
}
var QUESTION_HINT = /[?？]|吗|呢|怎么|为何|为什么|如何|哪(一|个|些|里)|是不是|有没有|求推荐|有人知道/;
function hasQuestion(text) {
  return QUESTION_HINT.test(text);
}
function hasLink(text) {
  return /https?:\/\/|www\./i.test(text);
}
function truncateWithEllipsis(s, max) {
  if (max <= 0) return "";
  const chars = [...s];
  if (chars.length <= max) return s;
  return chars.slice(0, Math.max(1, max - 1)).join("") + "\u2026";
}
function median(nums) {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}
function percentile(nums, p) {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p / 100 * sorted.length) - 1));
  return sorted[idx];
}
function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function parseDoubanTime(s) {
  if (!s) return Number.NaN;
  const m = s.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
  if (!m) return Number.NaN;
  const [, y, mo, d, h, mi, se] = m;
  return new Date(
    Number(y),
    Number(mo) - 1,
    Number(d),
    Number(h),
    Number(mi),
    Number(se)
  ).getTime();
}
function floorLabel(floor) {
  return `#${floor}`;
}

// src/data/normalizer.ts
function normalizeComments(raw) {
  const seen = /* @__PURE__ */ new Set();
  const unique = [];
  for (const c of raw) {
    const id = String(c.id ?? "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    unique.push(c);
  }
  const indexed = unique.map((c, i) => ({ c, i, t: parseDoubanTime(c.create_time ?? "") }));
  indexed.sort((a, b) => {
    if (Number.isNaN(a.t) || Number.isNaN(b.t)) return a.i - b.i;
    if (a.t !== b.t) return a.t - b.t;
    return a.i - b.i;
  });
  const repeatCount = /* @__PURE__ */ new Map();
  return indexed.map(({ c }, idx) => {
    const text = normalizeText(String(c.text ?? ""));
    const authorId = String(c.author?.id ?? "unknown");
    const authorName = String(c.author?.name ?? "\u533F\u540D");
    const key = `${authorId}\0${text}`;
    const occurrence = (repeatCount.get(key) ?? 0) + 1;
    repeatCount.set(key, occurrence);
    const tags = [];
    if (isShort(text)) tags.push("short");
    if (occurrence > 1) tags.push("repeat");
    if (isNoise(text)) tags.push("noise");
    if (hasQuestion(text)) tags.push("question");
    if (hasLink(text)) tags.push("link");
    return {
      id: String(c.id),
      floor: idx + 1,
      authorId,
      authorName,
      authorIsManager: Boolean(c.author?.is_manager),
      text,
      likes: Math.max(0, Number(c.vote_count ?? 0) || 0),
      createdAt: String(c.create_time ?? ""),
      ipLocation: String(c.ip_location ?? ""),
      folded: Boolean(c.is_folded),
      deleted: Boolean(c.is_deleted),
      photos: Array.isArray(c.photos) ? c.photos.length : 0,
      tags
    };
  });
}
function tagCount(comments, tag) {
  let n = 0;
  for (const c of comments) if (c.tags.includes(tag)) n += 1;
  return n;
}
function maskAuthors(comments, title) {
  const mapping = /* @__PURE__ */ new Map();
  let seq = 0;
  for (const c of comments) {
    if (!mapping.has(c.authorName)) {
      seq += 1;
      mapping.set(c.authorName, `\u7528\u6237${seq}`);
    }
  }
  const masked = comments.map((c) => ({
    ...c,
    authorName: mapping.get(c.authorName) ?? c.authorName
  }));
  return { comments: masked, title, mapping };
}

// src/data/stats.ts
function computeStats(topic, comments, declaredTotal = comments.length) {
  const total = comments.length;
  const speakerMap = /* @__PURE__ */ new Map();
  const ipMap = /* @__PURE__ */ new Map();
  const heatMap = /* @__PURE__ */ new Map();
  const lengths = [];
  const likes = [];
  const times = [];
  for (const c of comments) {
    speakerMap.set(c.authorName, (speakerMap.get(c.authorName) ?? 0) + 1);
    const ip = c.ipLocation || "\u672A\u77E5";
    ipMap.set(ip, (ipMap.get(ip) ?? 0) + 1);
    lengths.push(charLength(c.text));
    likes.push(c.likes);
    const t = parseDoubanTime(c.createdAt);
    if (!Number.isNaN(t)) {
      times.push(t);
      const d = new Date(t);
      const slot = `${String(d.getHours()).padStart(2, "0")}:${d.getMinutes() < 30 ? "00" : "30"}`;
      heatMap.set(slot, (heatMap.get(slot) ?? 0) + 1);
    }
  }
  const speakers = [...speakerMap.entries()].map(([authorName, floors]) => ({ authorName, floors, share: total ? floors / total : 0 })).sort((a, b) => b.floors - a.floors);
  const ipDistribution = [...ipMap.entries()].map(([location, count]) => ({ location, count })).sort((a, b) => b.count - a.count).slice(0, 10);
  const heat = [...heatMap.entries()].map(([slot, count]) => ({ slot, count })).sort((a, b) => a.slot.localeCompare(b.slot));
  const sortedTimes = [...times].sort((a, b) => a - b);
  const first = sortedTimes[0] ?? Number.NaN;
  const last = sortedTimes[sortedTimes.length - 1] ?? Number.NaN;
  const spanMs = Number.isNaN(first) || Number.isNaN(last) ? 0 : last - first;
  const spanHours = spanMs / 36e5;
  const avgIntervalMinutes = total > 1 && spanMs > 0 ? spanMs / 6e4 / (total - 1) : 0;
  const withLikes = likes.filter((x) => x > 0).length;
  const top5 = speakers.slice(0, 5).reduce((sum, s) => sum + s.floors, 0);
  return {
    total,
    declaredTotal,
    topicCommentsCount: topic.commentsCount,
    authors: speakerMap.size,
    topSpeakers: speakers.slice(0, 10),
    top5Share: total ? top5 / total : 0,
    startAt: comments[0]?.createdAt ?? "",
    endAt: comments[total - 1]?.createdAt ?? "",
    spanHours: Math.round(spanHours * 10) / 10,
    avgIntervalMinutes: Math.round(avgIntervalMinutes * 10) / 10,
    charsTotal: lengths.reduce((a, b) => a + b, 0),
    avgChars: total ? Math.round(lengths.reduce((a, b) => a + b, 0) / total * 100) / 100 : 0,
    medianChars: median(lengths),
    shortCount: tagCount(comments, "short"),
    repeatCount: tagCount(comments, "repeat"),
    noiseCount: tagCount(comments, "noise"),
    questionCount: tagCount(comments, "question"),
    linkCount: tagCount(comments, "link"),
    photoComments: comments.filter((c) => c.photos > 0).length,
    foldedCount: comments.filter((c) => c.folded).length,
    likesSum: likes.reduce((a, b) => a + b, 0),
    withLikes,
    maxLikes: likes.length ? Math.max(...likes) : 0,
    p50Likes: percentile(likes, 50),
    p90Likes: percentile(likes, 90),
    zeroLikeRate: total ? Math.round((total - withLikes) / total * 1e4) / 1e4 : 0,
    ipDistribution,
    heat
  };
}

// src/analysis/mode.ts
function classifyMode(topic, stats) {
  if (topic.isEvent) return { mode: "event", reason: "\u8C46\u74E3\u6807\u8BB0\u4E3A\u4E8B\u4EF6\u5E16" };
  const entities = stats.topSpeakers.length;
  const concentration = stats.top5Share;
  const chatScore = (stats.avgChars < 45 ? 2 : 0) + (stats.zeroLikeRate > 0.6 ? 2 : 0) + (stats.authors >= 30 ? 1 : 0) + (stats.maxLikes <= 30 ? 1 : 0) + (stats.shortCount / Math.max(1, stats.total) > 0.12 ? 1 : 0);
  const eventScore = (stats.avgChars > 80 ? 2 : 0) + (stats.zeroLikeRate < 0.5 ? 2 : 0) + (stats.maxLikes > 60 ? 1 : 0) + (concentration > 0.35 && entities >= 3 ? 1 : 0);
  if (chatScore >= eventScore + 2) {
    return {
      mode: "chat",
      reason: `\u95F2\u804A\u7279\u5F81\u660E\u663E\uFF1A\u5747\u957F ${stats.avgChars} \u5B57\u3001\u96F6\u8D5E\u7387 ${(stats.zeroLikeRate * 100).toFixed(0)}%\u3001\u6700\u9AD8\u8D5E ${stats.maxLikes}`
    };
  }
  if (eventScore >= chatScore + 2) {
    return {
      mode: "event",
      reason: `\u4E8B\u4EF6\u7279\u5F81\u660E\u663E\uFF1A\u5747\u957F ${stats.avgChars} \u5B57\u3001\u6700\u9AD8\u8D5E ${stats.maxLikes}\u3001Top5 \u96C6\u4E2D\u5EA6 ${(concentration * 100).toFixed(0)}%`
    };
  }
  return { mode: "mixed", reason: "\u7279\u5F81\u4E0D\u660E\u663E\uFF0C\u6DF7\u5408\u6A21\u5F0F" };
}

// src/analysis/incremental.ts
function planIncremental(all, previousTotal, lastCommentId) {
  if (!previousTotal || previousTotal <= 0) {
    return {
      isIncremental: false,
      target: all,
      previousTotal: 0,
      added: all.length,
      note: "\u9996\u6B21\u5206\u6790\uFF0C\u5168\u91CF\u5904\u7406"
    };
  }
  if (lastCommentId) {
    const idx = all.findIndex((c) => c.id === lastCommentId);
    if (idx >= 0) {
      const added = all.slice(idx + 1);
      return {
        isIncremental: added.length > 0,
        target: added.length > 0 ? added : all,
        previousTotal,
        added: added.length,
        note: added.length > 0 ? `\u589E\u91CF\uFF1A\u951A\u70B9\u540E\u65B0\u589E ${added.length} \u5C42` : "\u65E0\u65B0\u589E\u697C\u5C42"
      };
    }
  }
  const byTotal = all.filter((c) => c.floor > previousTotal);
  return {
    isIncremental: byTotal.length > 0,
    target: byTotal.length > 0 ? byTotal : all,
    previousTotal,
    added: byTotal.length,
    note: byTotal.length > 0 ? `\u589E\u91CF\uFF08\u8FD1\u4F3C\uFF09\uFF1A\u951A\u70B9\u7F3A\u5931\uFF0C\u6309\u697C\u5C42\u53F7\u63A8\u65AD\u65B0\u589E ${byTotal.length} \u5C42` : "\u951A\u70B9\u7F3A\u5931\u4E14\u65E0\u65B0\u697C\u5C42\uFF0C\u6309\u5168\u91CF\u5904\u7406"
  };
}
function uniqStrings(values, cap = 40) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const v of values) {
    const key = v.trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
    if (out.length >= cap) break;
  }
  return out;
}
function higherHotness(a, b) {
  const score = (s) => (s.match(/🔥/g)?.length ?? 0) * 10 + (/👍/.test(s) ? 1 : 0);
  if (!a) return b;
  if (!b) return a;
  return score(b) > score(a) ? b : a;
}
function mergeIncrementalResult(previous, incoming, opts) {
  const maxTopics = Math.max(1, opts.maxTopics ?? 12);
  const byEntity = /* @__PURE__ */ new Map();
  const keyOf = (entity) => entity.replace(/\s+/g, "").toLowerCase();
  for (const topic of previous.topics ?? []) {
    const key = keyOf(topic.entity);
    if (!key) continue;
    byEntity.set(key, {
      ...topic,
      citations: [...topic.citations ?? []]
    });
  }
  for (const topic of incoming.topics ?? []) {
    const key = keyOf(topic.entity);
    if (!key) continue;
    const old = byEntity.get(key);
    if (!old) {
      byEntity.set(key, { ...topic, citations: [...topic.citations ?? []] });
      continue;
    }
    byEntity.set(key, {
      entity: old.entity || topic.entity,
      // 描述是「叠加」而不是二选一：旧描述作底，新描述接在后面（相同就不重复）
      description: (() => {
        const a = (old.description ?? "").trim();
        const b = (topic.description ?? "").trim();
        if (!a) return b;
        if (!b || a === b || a.includes(b)) return a;
        return `${a}\uFF1B${b}`.slice(0, 300);
      })(),
      hotness: higherHotness(old.hotness, topic.hotness),
      // 立场冲突时标 mixed，别让增量把旧结论的立场冲掉
      sentiment: old.sentiment === topic.sentiment ? old.sentiment : "mixed",
      citations: uniqStrings([...old.citations ?? [], ...topic.citations ?? []])
    });
  }
  const topics = [...byEntity.values()].sort((a, b) => {
    const score = (t) => (t.hotness.match(/🔥/g)?.length ?? 0) * 10 + (t.citations?.length ?? 0);
    return score(b) - score(a);
  }).slice(0, maxTopics);
  const hotById = /* @__PURE__ */ new Map();
  for (const h of [...previous.hotComments ?? [], ...incoming.hotComments ?? []]) {
    if (!h || !h.commentId) continue;
    if (!hotById.has(h.commentId)) hotById.set(h.commentId, h);
  }
  const highlightKeys = /* @__PURE__ */ new Set();
  const highlights = [];
  for (const h of [...previous.highlights ?? [], ...incoming.highlights ?? []]) {
    if (!h) continue;
    const key = `${h.commentId}|${h.label}|${h.quote.slice(0, 24)}`;
    if (highlightKeys.has(key)) continue;
    highlightKeys.add(key);
    highlights.push(h);
  }
  const caveats = uniqStrings([
    ...previous.caveats ?? [],
    ...incoming.caveats ?? [],
    `\u589E\u91CF\u5408\u5E76\uFF1A\u5728 ${opts.previousTotal} \u5C42\u65E2\u6709\u7ED3\u8BBA\u4E0A\u53E0\u52A0\u672C\u8F6E\u65B0\u589E ${opts.added} \u5C42`
  ]);
  return {
    // 旧结论是底稿：只有旧的为空时才用新的
    headline: (previous.headline ?? "").trim() || (incoming.headline ?? ""),
    topics,
    hotComments: [...hotById.values()].slice(0, 12),
    highlights: highlights.slice(0, 12),
    caveats
  };
}

// src/analysis/aliases.ts
var MIN_LATIN_COUNT = 2;
var MAX_CANDIDATES = 72;
var MAX_LATIN_CANDIDATES = 24;
var MAX_CJK_CANDIDATES = 36;
var MAX_EMOJI_CANDIDATES = 12;
var MIN_EMOJI_COUNT = 3;
var TONE_EMOJI = /* @__PURE__ */ new Set([
  "\u{1F602}",
  "\u{1F923}",
  "\u{1F605}",
  "\u{1F62D}",
  "\u{1F97A}",
  "\u{1FAE0}",
  "\u{1F914}",
  "\u{1F921}",
  "\u{1F6AC}",
  "\u{1F349}",
  "\u{1F642}",
  "\u{1F60A}",
  "\u{1F60D}",
  "\u{1F621}",
  "\u{1F44D}",
  "\u2764",
  "\u{1F525}",
  "\u2728",
  "\u{1F389}",
  "\u{1F480}",
  "\u{1F979}",
  "\u{1F62E}",
  "\u{1F634}",
  "\u{1F644}",
  "\u{1F611}",
  "\u{1F636}",
  "\u{1FAE1}",
  "\u{1F92A}"
]);
var EMOJI_ONE = new RegExp("^\\p{Extended_Pictographic}\\uFE0F?$", "u");
function isEmoji(term) {
  return EMOJI_ONE.test(term);
}
var MAX_SAMPLES = 2;
var FUNCTION_CHARS = new Set(
  "\u7684\u4E86\u662F\u4E0D\u4E5F\u90FD\u5F88\u5C31\u8FD8\u5728\u6709\u6211\u4F60\u4ED6\u5979\u5B83\u8FD9\u90A3\u4E48\u5417\u5427\u554A\u5440\u5462\u7740\u8FC7\u628A\u88AB\u7ED9\u8BA9\u4ECE\u5230\u548C\u4E0E\u6216\u4F46\u800C\u4E14\u53EA\u53C8\u518D\u624D\u5DF2\u7ECF\u5982\u679C\u56E0\u4E3A\u6240\u4EE5\u7136\u800C\u4E8E\u662F\u5374\u5012\u7ADF\u7136\u5C45\u7136\u51E0\u4E4E\u5DEE\u4E0D\u591A\u591A\u5C11\u4E0A\u4E0B\u91CC\u5916\u524D\u540E\u4E2D\u95F4\u4E00\u4E2A\u4E9B\u70B9\u6837\u79CD\u6B21\u70B9\u513F\u5417\u561B\u5462".split("")
);
var BLACKLIST_TERMS = /* @__PURE__ */ new Set([
  "\u5237\u5230",
  "\u770B\u4E86",
  "\u770B\u5230",
  "\u542C\u7684",
  "\u89C9\u5F97",
  "\u611F\u89C9",
  "\u77E5\u9053",
  "\u95EE\u9898",
  "\u7C89\u4E1D",
  "\u6709\u4EBA",
  "\u51FA\u6765",
  "\u8D77\u6765",
  "\u4E0B\u6765",
  "\u4E0A\u6765",
  "\u8FC7\u6765",
  "\u56DE\u6765",
  "https",
  "http",
  "www",
  "com",
  "html",
  "repo",
  "\u89C9\u5F97",
  "\u4EE5\u4E3A",
  "\u4E4B\u524D",
  "\u4E4B\u540E",
  "\u4EE5\u540E",
  "\u4EE5\u524D",
  "\u65F6\u5019",
  "\u73B0\u5728",
  "\u771F\u7684",
  "\u597D\u50CF"
]);
var URLISH = /^(https?|www|com|cn|net|html|htm|jpe?g|png|gif)$/i;
var PROSE_TERMS = /* @__PURE__ */ new Set([
  "\u53EF\u80FD",
  "\u5F00\u59CB",
  "\u7B2C\u4E09",
  "\u76F4\u63A5",
  "\u5927\u6982",
  "\u5174\u8DA3",
  "\u8BA1\u5212",
  "\u8BA8\u8BBA",
  "\u6CA1\u770B",
  "\u611F\u89C9",
  "\u77E5\u9053",
  "\u73B0\u5728",
  "\u8BC4\u8BBA",
  "\u56E0\u4E3A",
  "\u6240\u4EE5",
  "\u4F46\u662F",
  "\u6216\u8005",
  "\u800C\u4E14",
  "\u867D\u7136",
  "\u4E8E\u662F",
  "\u7136\u540E",
  "\u5982\u679C",
  "\u4E5F\u8BB8",
  "\u5E94\u8BE5",
  "\u9700\u8981",
  "\u51C6\u5907",
  "\u53D1\u73B0",
  "\u8868\u793A",
  "\u786E\u5B9E",
  "\u5B8C\u5168",
  "\u57FA\u672C",
  "\u4E00\u822C",
  "\u5E73\u65F6",
  "\u7ECF\u5E38",
  "\u5076\u5C14",
  "\u7A81\u7136",
  "\u5C45\u7136",
  "\u7ADF\u7136",
  "\u679C\u7136",
  "\u4E00\u76F4",
  "\u7EC8\u4E8E",
  "\u91CD\u65B0",
  "\u7EE7\u7EED",
  "\u5176\u4ED6",
  "\u522B\u7684",
  "\u67D0\u4E9B",
  "\u5404\u79CD",
  "\u5168\u90E8",
  "\u6240\u6709",
  "\u6BCF\u4E2A",
  "\u8BC4\u8BBA",
  "\u8BC4\u8BBA\u533A",
  "\u5C0F\u7EA2\u4E66",
  "\u6296\u97F3",
  "\u5FAE\u535A",
  "\u76F4\u64AD",
  "\u89C6\u9891",
  "\u5B57\u5E55",
  "\u94FE\u63A5",
  "\u5730\u5740",
  "\u56FE\u7247",
  "\u5C01\u9762",
  "\u6807\u9898",
  "\u5185\u5BB9",
  "\u6D88\u606F",
  "\u901A\u77E5",
  "\u8BB0\u5F97",
  "\u751A\u81F3",
  "\u5C0F\u65F6",
  "\u672C\u6765",
  "\u610F\u601D",
  "\u53CD\u6B63",
  "\u5F53\u5E74",
  "\u624B\u673A",
  "\u5F53\u65F6",
  "\u722C\u697C",
  "\u4E0A\u9762",
  "\u4E0B\u9762",
  "\u524D\u9762",
  "\u540E\u9762",
  "\u5DE6\u53F3",
  "\u597D\u50CF",
  "\u4E00\u5B9A",
  "\u53EA\u662F",
  "\u5C31\u8FD9",
  "\u8FD9\u4E0D",
  "\u8FD9\u79CD",
  "\u90A3\u79CD"
]);
function isFragmentOfCommonWord(term) {
  for (const word of [...PROSE_TERMS, ...STOP_TERMS]) {
    if (word.length > term.length && word.includes(term)) return true;
  }
  return false;
}
var LINK_CONTEXT = /https?:\/\/|www\.|xhslink|b23\.tv|bilibili|小红书|抖音/;
var STOP_TERMS = /* @__PURE__ */ new Set([
  "\u54C8\u54C8",
  "\u54C8\u54C8\u54C8",
  "\u7B11\u6B7B",
  "\u771F\u7684",
  "\u4F46\u662F",
  "\u6240\u4EE5",
  "\u7136\u540E",
  "\u89C9\u5F97",
  "\u5176\u5B9E",
  "\u611F\u89C9",
  "\u4ECA\u5929",
  "\u6628\u5929",
  "\u660E\u5929",
  "\u521A\u624D",
  "\u73B0\u5728",
  "\u4EE5\u540E",
  "\u4EE5\u524D",
  "\u65F6\u5019",
  "\u4E1C\u897F",
  "\u4E8B\u60C5",
  "\u4E00\u4E2A",
  "\u8FD9\u4E2A",
  "\u90A3\u4E2A",
  "\u4EC0\u4E48",
  "\u600E\u4E48",
  "\u4E3A\u4EC0\u4E48",
  "\u6709\u6CA1\u6709",
  "\u662F\u4E0D\u662F",
  "\u53EF\u4EE5",
  "\u4E0D\u884C",
  "\u6CA1\u6709",
  "\u6211\u4EEC",
  "\u4F60\u4EEC",
  "\u4ED6\u4EEC",
  "\u5979\u4EEC",
  "\u5927\u5BB6",
  "\u81EA\u5DF1",
  "\u522B\u4EBA",
  "\u4EBA\u5BB6",
  "\u697C\u4E3B",
  "\u6C99\u53D1",
  "\u524D\u6392",
  "\u652F\u6301",
  "\u8C22\u8C22",
  "\u62B1\u6B49",
  "\u559C\u6B22",
  "\u8BA8\u538C",
  "\u597D\u770B",
  "\u96BE\u770B",
  "\u4E00\u6837",
  "\u4E00\u6837",
  "\u4E0D\u662F",
  "\u5C31\u662F",
  "\u8FD8\u6709",
  "\u4E5F\u662F",
  "\u90FD\u662F",
  "\u771F\u662F",
  "\u597D\u50CF",
  "\u5E94\u8BE5",
  "\u77E5\u9053",
  "\u4E0D\u77E5",
  "\u4E0D\u77E5\u9053",
  "\u770B\u5230",
  "\u542C\u8BF4",
  "\u5BF9\u554A",
  "\u662F\u7684",
  "\u5BF9\u7684",
  "\u786E\u5B9E",
  "\u5B8C\u5168",
  "\u8282\u76EE",
  "\u7EFC\u827A",
  "\u97F3\u7EFC",
  "\u8C46\u74E3",
  "\u5C0F\u7EC4",
  "\u5E16\u5B50",
  "\u697C\u5C42",
  "\u8BC4\u8BBA",
  "\u56DE\u590D",
  "\u697C\u4E0A",
  "\u7B2C\u4E00",
  "\u7B2C\u4E8C",
  "\u6700\u540E",
  "\u975E\u5E38",
  "\u7279\u522B",
  "\u6709\u70B9",
  "\u4E00\u70B9",
  "\u4E00\u4E9B",
  "\u8FD9\u6837",
  "\u90A3\u6837",
  "\u5982\u679C",
  "\u56E0\u4E3A",
  "\u867D\u7136",
  "\u800C\u4E14",
  "\u6216\u8005",
  "\u4E0D\u8FC7",
  "\u53EA\u662F",
  "\u5DF2\u7ECF",
  "\u8FD8\u5728",
  "\u8FD8\u662F"
]);
function isLatin(s) {
  return /^[A-Za-z][A-Za-z0-9]*$/.test(s);
}
function looksLikeName(term) {
  if (/^[\d\s]+$/.test(term)) return false;
  if (isEmoji(term)) return !TONE_EMOJI.has(term.replace(/\uFE0F/g, ""));
  if (STOP_TERMS.has(term)) return false;
  if (BLACKLIST_TERMS.has(term.toLowerCase())) return false;
  if (PROSE_TERMS.has(term)) return false;
  if (URLISH.test(term)) return false;
  if (/^(.)\1+$/u.test(term)) return false;
  if (/^[\u4e00-\u9fff]+$/.test(term) && isFragmentOfCommonWord(term)) return false;
  if (/^[\u4e00-\u9fff]+$/.test(term)) {
    for (const ch of term) if (FUNCTION_CHARS.has(ch)) return false;
  }
  if (/^[\u4e00-\u9fff]{2,4}$/.test(term)) return true;
  if (/^[A-Za-z][A-Za-z0-9]{1,4}$/.test(term)) return true;
  return false;
}
function bump(map, term, context) {
  if (!looksLikeName(term)) return;
  if (LINK_CONTEXT.test(context)) return;
  const key = isLatin(term) ? term.toLowerCase() : term;
  const found = map.get(key);
  if (found) {
    found.count += 1;
    if (found.samples.length < MAX_SAMPLES && !found.samples.includes(context)) {
      found.samples.push(context);
    }
    return;
  }
  map.set(key, { count: 1, samples: [context], display: term });
}
function collectAliasCandidates(comments, ipLocations = []) {
  const map = /* @__PURE__ */ new Map();
  const banned = /* @__PURE__ */ new Set([...STOP_TERMS, ...ipLocations.filter((x) => x.length <= 3)]);
  for (const rawComment of comments) {
    const text = rawComment.text.replace(/https?:\/\/\S+|www\.\S+/gi, " ");
    if (!text.trim()) continue;
    const context = truncateWithEllipsis(text.replace(/\s+/g, " "), 40);
    for (const run of text.match(/[\u4e00-\u9fff]{2,}/g) ?? []) {
      const maxN = Math.min(4, run.length);
      for (let n = 2; n <= maxN; n += 1) {
        for (let i = 0; i + n <= run.length; i += 1) {
          const term = run.slice(i, i + n);
          if (banned.has(term)) continue;
          bump(map, term, context);
        }
      }
    }
    for (const token of text.match(/[A-Za-z][A-Za-z0-9]{1,4}/g) ?? []) {
      const upper = token.toUpperCase();
      const lower = token.toLowerCase();
      if (["the", "and", "you", "for", "not", "but", "all", "can", "get", "one", "are"].includes(lower)) {
        continue;
      }
      if (STOP_TERMS.has(token)) continue;
      if (token.length >= 2) bump(map, token, context);
      if (upper !== token && upper.length >= 2) bump(map, upper, context);
    }
    for (const m of text.matchAll(new RegExp("(\\p{Extended_Pictographic}\\uFE0F?)", "gu"))) {
      bump(map, m[1], context);
    }
    for (const m of text.matchAll(/[「“《]([^」”》]{2,8})[」”》]/g)) {
      const quoted = m[1];
      if (quoted) bump(map, quoted, context);
    }
  }
  const entries = [...map.entries()].filter(([term, bucket]) => {
    const th = isEmoji(term) ? MIN_EMOJI_COUNT : isLatin(term) ? MIN_LATIN_COUNT : term.length >= 3 ? 4 : 8;
    return bucket.count >= th;
  });
  const terms = entries.map(([term, bucket]) => ({ key: term, display: bucket.display }));
  const pruned = entries.filter(([term, bucket]) => {
    for (const other of terms) {
      if (other.key === term || other.key.length <= term.length) continue;
      if (!other.key.includes(term)) continue;
      const otherCount = map.get(other.key)?.count ?? 0;
      if (otherCount >= bucket.count) return false;
    }
    return true;
  });
  const ranked = pruned.map(([, bucket]) => ({ term: bucket.display, count: bucket.count, samples: bucket.samples })).sort((a, b) => b.count - a.count || b.term.length - a.term.length);
  const emojiRanked = ranked.filter((c) => isEmoji(c.term));
  const latinRanked = ranked.filter((c) => isLatin(c.term));
  const cjkRanked = ranked.filter((c) => !isLatin(c.term) && !isEmoji(c.term));
  const picked = [
    ...latinRanked.slice(0, MAX_LATIN_CANDIDATES),
    ...emojiRanked.slice(0, MAX_EMOJI_CANDIDATES),
    ...cjkRanked.slice(0, MAX_CJK_CANDIDATES)
  ];
  return picked.sort((a, b) => b.count - a.count || b.term.length - a.term.length).slice(0, MAX_CANDIDATES);
}
function buildAliasPrompt(candidates, topicTitle) {
  const system = `\u4F60\u5728\u5E2E\u4E00\u4E2A\u8C46\u74E3\u5C0F\u7EC4\u8BA8\u8BBA\u7684\u5206\u6790\u5668\u505A\u300C\u4EE3\u53F7\u6D88\u6B67\u300D\u3002

\u5C0F\u7EC4\u8BA8\u8BBA\u5A31\u4E50\u5708\u65F6\uFF0C\u540C\u4E00\u4E2A\u4EBA\u4F1A\u6709\u5F88\u591A\u53EB\u6CD5\uFF1A\u5168\u540D\u3001\u6635\u79F0\u3001\u62FC\u97F3\u9996\u5B57\u6BCD\u3001\u8C10\u97F3\u3001\u5916\u53F7\u3001"\u67D0\u9876\u6D41"\u4E4B\u7C7B\u7684\u6307\u4EE3\u3002

\u3010\u4F60\u7684\u4EFB\u52A1\u3011
\u53EA\u770B\u4E0B\u9762\u7ED9\u51FA\u7684\u5019\u9009\u8BCD\u548C\u5B83\u4EEC\u5728\u697C\u91CC\u51FA\u73B0\u7684\u539F\u53E5\uFF0C\u5224\u65AD\u54EA\u4E9B\u662F**\u540C\u4E00\u4E2A\u4EBA\u7684\u4E0D\u540C\u53EB\u6CD5**\uFF0C\u628A\u5B83\u4EEC\u5F52\u6210\u4E00\u7EC4\u3002

\u3010\u94C1\u5F8B\u3011
- \u53EA\u6709\u80FD\u4ECE\u7ED9\u51FA\u7684\u539F\u53E5\u91CC\u770B\u51FA\u662F\u540C\u4E00\u4EBA\uFF0C\u624D\u5F52\u7EC4\uFF1B\u770B\u4E0D\u51FA\u6765\u5C31\u4E0D\u8981\u731C
- \u4E0D\u786E\u5B9A\u7684\u5B81\u53EF\u5355\u72EC\u653E\u7740\uFF0C\u4E5F\u4E0D\u8981\u5408\u5E76\u2014\u2014\u9519\u8BEF\u5408\u5E76\u6BD4\u4E0D\u5408\u5E76\u5371\u5BB3\u5927\u5F97\u591A
- canonical \u7528\u6700\u6B63\u5F0F\u6216\u6700\u5E38\u89C1\u7684\u90A3\u4E2A\u5199\u6CD5
- \u81F3\u5C11\u4E24\u4E2A\u6210\u5458\u7684\u7EC4\u624D\u6709\u610F\u4E49\uFF1B\u5355\u4E2A\u8BCD\u4E0D\u8981\u8F93\u51FA
- \u6CA1\u6709\u53EF\u5F52\u5E76\u7684\u5C31\u8F93\u51FA {"groups":[]}

\u3010\u8F93\u51FA\u3011
\u53EA\u8F93\u51FA JSON\uFF0C\u4E0D\u8981\u89E3\u91CA\uFF0C\u4E0D\u8981 Markdown\u3002\u683C\u5F0F\uFF1A
{"groups":[{"canonical":"\u5168\u540D","aliases":["\u7F29\u5199","\u6635\u79F0"]}]}`;
  const lines = candidates.map((c, i) => {
    const samples = c.samples.map((s) => `\u300C${s}\u300D`).join(" ");
    return `${i + 1}. ${c.term}\uFF08\u51FA\u73B0 ${c.count} \u6B21\uFF09${samples}`;
  }).join("\n");
  const user = `\u5E16\u5B50\u6807\u9898\uFF1A${topicTitle}

\u5019\u9009\u8BCD\uFF08\u6309\u51FA\u73B0\u6B21\u6570\u6392\u5E8F\uFF09\uFF1A
${lines}`;
  return { system, user };
}
function parseAliasTable(value, knownTerms) {
  if (!value || typeof value !== "object") return null;
  const groupsRaw = value["groups"];
  if (!Array.isArray(groupsRaw)) return null;
  const groups = [];
  const seen = /* @__PURE__ */ new Set();
  for (const item of groupsRaw) {
    if (!item || typeof item !== "object") continue;
    const obj = item;
    const canonical = typeof obj["canonical"] === "string" ? obj["canonical"].trim() : "";
    if (!canonical || canonical.length > 20) continue;
    const aliasesRaw = Array.isArray(obj["aliases"]) ? obj["aliases"] : [];
    const aliases = [];
    for (const a of aliasesRaw) {
      if (typeof a !== "string") continue;
      const term = a.trim();
      if (!term || term.length > 20) continue;
      if (term === canonical) continue;
      if (knownTerms && !knownTerms.has(term)) continue;
      if (!aliases.includes(term)) aliases.push(term);
    }
    if (aliases.length === 0) continue;
    if (seen.has(canonical)) continue;
    seen.add(canonical);
    groups.push({ canonical, aliases: aliases.slice(0, 6) });
    if (groups.length >= 20) break;
  }
  return { groups };
}
function renderGlossary(table) {
  if (!table || table.groups.length === 0) return "";
  const lines = table.groups.map(
    (g) => `- ${g.canonical} \u2190 ${g.aliases.join("\u3001")}\uFF08\u4EE5\u4E0B\u53EB\u6CD5\u90FD\u6307\u540C\u4E00\u4E2A\u4EBA\uFF09`
  );
  return `\u3010\u4EE3\u53F7\u5BF9\u7167\uFF08\u7531\u7A0B\u5E8F\u5F52\u7EB3\uFF0C\u52A1\u5FC5\u6309\u6B64\u5408\u5E76\u540C\u4E00\u4EBA\u7269\uFF09\u3011
${lines.join("\n")}`;
}
function mergeAliasTables(previous, next) {
  const map = /* @__PURE__ */ new Map();
  for (const table of [previous, next]) {
    for (const g of table?.groups ?? []) {
      const set = map.get(g.canonical) ?? /* @__PURE__ */ new Set();
      for (const a of g.aliases) set.add(a);
      map.set(g.canonical, set);
    }
  }
  return {
    groups: [...map.entries()].map(([canonical, aliases]) => ({ canonical, aliases: [...aliases] })).filter((g) => g.aliases.length > 0)
  };
}

// src/lexicon/scan.ts
var MAX_GLOSSARY_CHARS = 3e3;
var MAX_HIT_ENTRIES = 40;
function countOccurrences(haystack, needle) {
  if (!needle) return 0;
  let count = 0;
  let index = haystack.indexOf(needle);
  while (index >= 0) {
    count += 1;
    index = haystack.indexOf(needle, index + needle.length);
  }
  return count;
}
function scanLexicon(lexicon, comments) {
  if (!lexicon || comments.length === 0) return [];
  const entries = confirmedEntries(lexicon);
  if (entries.length === 0) return [];
  const joined = comments.map((c) => c.text).join("\n");
  const hits = [];
  for (const entry of entries) {
    const matched = [];
    let count = 0;
    const terms = [entry.canonical, ...entry.aliases];
    for (const term of terms) {
      const n = countOccurrences(joined, term);
      if (n > 0) {
        matched.push(term);
        count += n;
      }
    }
    if (matched.length === 0) continue;
    hits.push({
      canonical: entry.canonical,
      kind: entry.kind,
      meaning: entry.meaning,
      aliases: entry.aliases,
      matched,
      count
    });
  }
  return hits.sort((a, b) => b.count - a.count).slice(0, MAX_HIT_ENTRIES);
}
function renderLexiconGlossary(hits) {
  if (hits.length === 0) return "";
  const aliasLines = [];
  const jargonLines = [];
  let used = 0;
  for (const hit of hits) {
    const others = hit.matched.filter((m) => m !== hit.canonical);
    if (hit.kind === "jargon") {
      if (!hit.meaning) continue;
      const line2 = `- ${hit.matched.join(" / ")} = ${hit.meaning}`;
      if (used + line2.length > MAX_GLOSSARY_CHARS) break;
      used += line2.length;
      jargonLines.push(line2);
      continue;
    }
    if (others.length === 0) continue;
    const what = hit.kind === "show" ? "\u540C\u4E00\u4E2A\u8282\u76EE/\u4F5C\u54C1" : "\u540C\u4E00\u4E2A\u4EBA";
    const line = `- ${hit.canonical} \u2190 ${others.join("\u3001")}\uFF08\u4EE5\u4E0B\u53EB\u6CD5\u90FD\u6307${what}\uFF09`;
    if (used + line.length > MAX_GLOSSARY_CHARS) break;
    used += line.length;
    aliasLines.push(line);
  }
  const blocks = [];
  if (aliasLines.length > 0) {
    blocks.push(`\u3010\u672C\u7EC4\u4EE3\u53F7\u5BF9\u7167\uFF08\u7528\u6237\u5DF2\u786E\u8BA4\uFF0C\u52A1\u5FC5\u6309\u6B64\u5408\u5E76\u540C\u4E00\u5BF9\u8C61\uFF09\u3011
${aliasLines.join("\n")}`);
  }
  if (jargonLines.length > 0) {
    blocks.push(`\u3010\u672C\u7EC4\u9ED1\u8BDD\u91CA\u4E49\uFF08\u4EC5\u5E2E\u52A9\u7406\u89E3\uFF0C\u4E0D\u8981\u636E\u6B64\u5408\u5E76\u4EBA\u7269\uFF09\u3011
${jargonLines.join("\n")}`);
  }
  return blocks.join("\n\n");
}
function novelTerms(candidates, lexicon, minCount = 2) {
  const known = /* @__PURE__ */ new Set();
  for (const e of lexicon?.entries ?? []) {
    if (e.archived) continue;
    known.add(e.canonical);
    for (const a of e.aliases) known.add(a);
  }
  return candidates.filter((c) => c.count >= minCount && !known.has(c.term));
}

// src/shared/token-budget.ts
var CJK_RANGES = [
  [13312, 19903],
  [19968, 40959],
  [63744, 64255],
  [12352, 12543],
  [44032, 55215],
  [12288, 12351]
];
var SAFETY = 1.08;
function isCjkCodePoint(cp) {
  return CJK_RANGES.some(([lo, hi]) => cp >= lo && cp <= hi);
}
function estimateTokens(text) {
  if (!text) return 0;
  let cost = 0;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (isCjkCodePoint(cp)) {
      cost += 1;
    } else if (cp === 32 || cp === 9) {
      cost += 0.25;
    } else if (cp === 10) {
      cost += 0.3;
    } else if (cp < 128) {
      cost += 0.28;
    } else {
      cost += 0.6;
    }
  }
  return Math.ceil(cost * SAFETY);
}
var PRESET_FACTOR = {
  eco: 0.5,
  balanced: 0.6,
  deep: 0.72
};
var PRESET_SEGMENT_CAP = {
  eco: 8e3,
  balanced: 12e3,
  deep: 16e3
};
var SEGMENT_FACTOR = {
  small: 0.6,
  auto: 1,
  large: 1.5
};
function planBudget(contextWindow, preset2, maxTopics, overrides = {}) {
  const win = Math.max(4096, Math.min(contextWindow, 4e6));
  const factor = PRESET_FACTOR[preset2];
  const promptBudget = Math.floor(win * factor);
  const autoOutput = Math.min(8192, Math.max(1024, Math.floor(win * 0.08) + maxTopics * 90));
  const cap = overrides.outputTokenCap && overrides.outputTokenCap > 0 ? Math.min(32768, overrides.outputTokenCap) : 0;
  const maxOutputTokens = cap > 0 ? cap : autoOutput;
  const segFactor = SEGMENT_FACTOR[overrides.segmentSize ?? "auto"];
  const segmentBudget = Math.max(
    800,
    Math.min(
      Math.floor(PRESET_SEGMENT_CAP[preset2] * segFactor),
      Math.max(1500, Math.floor(promptBudget * 0.55) * segFactor)
    )
  );
  return { contextWindow: win, promptBudget, segmentBudget, maxOutputTokens };
}

// src/analysis/prompts.ts
var BANNED_PHRASES = [
  "\u8BA8\u8BBA\u591A\u5143",
  "\u6C1B\u56F4\u8F7B\u677E",
  "\u5404\u6709\u89C2\u70B9",
  "\u4F17\u8BF4\u7EB7\u7EAD",
  "\u5F15\u8D77\u70ED\u8BAE",
  "\u503C\u5F97\u5173\u6CE8",
  "\u5185\u5BB9\u4E30\u5BCC"
];
var BANNED_HINT = BANNED_PHRASES.map((p) => `\u300C${p}\u300D`).join("");
var MAX_COMMENT_CHARS_IN_PROMPT = 300;
var FILLER_WORDS = /* @__PURE__ */ new Set([
  "\u554A",
  "\u54E6",
  "\u55EF",
  "\u54A6",
  "\u5509",
  "\u5440",
  "\u54C7",
  "\u5443",
  "\u989D",
  "\u5662",
  "\u55F7",
  "\u8BF6",
  "\u563F",
  "\u54C8",
  "\u597D",
  "\u9876",
  "\u8E72",
  "\u5360",
  "\u524D\u6392",
  "\u6C99\u53D1",
  "\u677F\u51F3",
  "\u6253\u5361",
  "mark",
  "\u652F\u6301",
  "\u5408\u5F71",
  "\u51B2",
  "1",
  "6",
  "666",
  "\u54C8\u54C8\u54C8\u54C8",
  "\u54C8\u54C8\u54C8",
  "\u54C8\u54C8",
  "\u5475\u5475",
  "\u563F\u563F",
  "\u563B\u563B",
  "\u7B11"
]);
function isFiller(c) {
  const text = c.text.replace(/\s/g, "");
  if (!text) return false;
  if (c.tags.includes("question") || c.tags.includes("link")) return false;
  if (c.photos > 0) return false;
  if (text.length > 4) return false;
  if (/^[\p{P}\p{S}]+$/u.test(text)) return true;
  if (/^[哈呵嘿嘻]{2,}[！!。.~～]*$/.test(text)) return true;
  if (/^(.)\1+$/u.test(text)) return true;
  const bare = text.replace(/[！!。.~～]+$/g, "").toLowerCase();
  return FILLER_WORDS.has(bare);
}
function isMediaOnly(c) {
  return c.text.replace(/\s/g, "").length === 0 && c.photos > 0;
}
function renderPromptComments(comments, opts = { compressNoise: true }) {
  const maxChars = opts.maxChars ?? MAX_COMMENT_CHARS_IN_PROMPT;
  const media = comments.filter(isMediaOnly);
  const echo = comments.filter(isFiller);
  const main = comments.filter((c) => !media.includes(c) && !echo.includes(c));
  const lines = [];
  let aggregated = 0;
  for (const c of main) {
    const compact = c.tags.includes("short");
    lines.push(compact ? formatCommentLineCompact(c, maxChars) : formatCommentLine(c, maxChars));
  }
  if (!opts.compressNoise) {
    for (const c of echo) lines.push(formatCommentLineCompact(c, maxChars));
    for (const c of media) lines.push(formatCommentLine(c, maxChars));
    return {
      text: lines.join("\n"),
      listed: comments.length,
      aggregated: 0,
      mediaCount: media.length,
      echoCount: echo.length
    };
  }
  if (media.length > 0) {
    const sample = media.slice(0, 6).map((c) => `#${c.floor}${c.photos > 1 ? `\xD7${c.photos}` : ""}`).join(" / ");
    lines.push(
      `[\u805A\u5408] \u7EAF\u56FE\u7247\u697C\u5C42 ${media.length} \u5C42\uFF08\u53EA\u6709\u56FE\u6CA1\u6709\u6587\u5B57\uFF09\uFF1A${sample}${media.length > 6 ? " \u2026" : ""}`
    );
    aggregated += media.length;
  }
  if (echo.length >= 8) {
    const sample = echo.slice(0, 10).map((c) => `#${c.floor} ${truncateWithEllipsis(c.text, 6)}`).join(" / ");
    lines.push(
      `[\u805A\u5408] \u7EAF\u8BED\u6C14/\u7EAF\u7B11\u58F0 ${echo.length} \u5C42\uFF08\u65E0\u4EFB\u4F55\u8BED\u4E49\uFF0C\u4EC5\u4F5C\u6C1B\u56F4\u53C2\u8003\uFF1B\u5176\u4F59\u89C1\u7EDF\u8BA1\uFF09\uFF1A${sample}${echo.length > 10 ? " \u2026" : ""}`
    );
    aggregated += echo.length;
  } else {
    for (const c of echo) lines.push(formatCommentLineCompact(c, maxChars));
  }
  return {
    text: lines.join("\n"),
    listed: comments.length - aggregated,
    aggregated,
    mediaCount: media.length,
    echoCount: echo.length
  };
}
function formatCommentLineCompact(c, maxChars = MAX_COMMENT_CHARS_IN_PROMPT) {
  const body = c.text.replace(/\s+/g, " ").trim() || (c.photos > 0 ? `[\u56FE\u7247\xD7${c.photos}]` : "");
  const like = c.likes > 0 ? ` [\u{1F44D}${c.likes}]` : "";
  return `#${c.floor}${like} ${c.authorName}: ${truncateWithEllipsis(body, maxChars)}`;
}
function formatCommentLine(c, maxChars = MAX_COMMENT_CHARS_IN_PROMPT) {
  const parts = [floorLabel(c.floor)];
  const meta = [];
  if (c.likes > 0) meta.push(`\u{1F44D}${c.likes}`);
  if (c.photos > 0) meta.push(`\u56FE${c.photos}`);
  if (c.folded) meta.push("\u6298\u53E0");
  if (meta.length) parts.push(`[${meta.join("|")}]`);
  parts.push(`${c.authorName}:`);
  const body = c.text.trim().length > 0 ? truncateWithEllipsis(c.text, maxChars) : c.photos > 0 ? `[\u56FE\u7247\xD7${c.photos}]` : "";
  parts.push(body);
  return parts.join(" ");
}
function formatStats(stats) {
  const speakers = stats.topSpeakers.slice(0, 5).map((s) => `${s.authorName}(${s.floors}\u5C42)`).join("\u3001");
  const heatTop = [...stats.heat].sort((a, b) => b.count - a.count).slice(0, 3);
  const heat = heatTop.map((h) => `${h.slot} ${h.count}\u5C42`).join("\u3001");
  const ips = stats.ipDistribution.slice(0, 4).map((i) => `${i.location}${i.count}`).join("\u3001");
  return [
    `- \u697C\u5C42\u6570 ${stats.total}\uFF08\u8C46\u74E3\u663E\u793A\u603B\u6570 ${stats.topicCommentsCount || stats.declaredTotal}\uFF09`,
    `- \u65F6\u95F4\u8DE8\u5EA6 ${stats.spanHours} \u5C0F\u65F6\uFF0C\u5E73\u5747\u6BCF ${stats.avgIntervalMinutes} \u5206\u949F\u4E00\u5C42`,
    `- \u53D1\u8A00\u8005 ${stats.authors} \u4EBA\uFF0CTop5 \u5360 ${(stats.top5Share * 100).toFixed(0)}%\uFF1A${speakers}`,
    `- \u6BCF\u5C42\u5E73\u5747 ${stats.avgChars} \u5B57\uFF08\u4E2D\u4F4D ${stats.medianChars} \u5B57\uFF09\uFF0C\u77ED\u56DE\u590D(<8\u5B57) ${stats.shortCount} \u5C42`,
    `- \u96F6\u8D5E\u7387 ${(stats.zeroLikeRate * 100).toFixed(0)}%\uFF0C\u6700\u9AD8\u8D5E ${stats.maxLikes}\uFF0CP90 \u8D5E ${stats.p90Likes}`,
    `- \u63D0\u95EE ${stats.questionCount} \u5C42\uFF0C\u542B\u56FE ${stats.photoComments} \u5C42\uFF0C\u91CD\u590D\u53D1\u8A00 ${stats.repeatCount} \u5C42`,
    heat ? `- \u6700\u70ED\u95F9\u65F6\u6BB5\uFF1A${heat}` : "",
    ips ? `- IP \u5C5E\u5730\u5206\u5E03\uFF1A${ips}` : ""
  ].filter(Boolean).join("\n");
}
var JSON_RULES = `\u3010\u8F93\u51FA\u683C\u5F0F\u3011
\u53EA\u8F93\u51FA\u4E00\u4E2A JSON \u5BF9\u8C61\uFF0C\u4E0D\u8981 markdown \u4EE3\u7801\u5757\uFF0C\u4E0D\u8981\u4EFB\u4F55\u89E3\u91CA\u6587\u5B57\u3002`;
var EVIDENCE_RULES = `\u3010\u8BC1\u636E\u8981\u6C42\u3011
- \u6BCF\u6761\u7ED3\u8BBA\u90FD\u5FC5\u987B\u80FD\u6307\u5411\u5177\u4F53\u697C\u5C42\uFF1Acitations / evidences \u91CC\u586B**\u697C\u5C42\u53F7**\uFF08\u5C31\u662F\u6BCF\u884C\u5F00\u5934 # \u540E\u9762\u90A3\u4E32\u6570\u5B57\uFF0C\u4F8B\u5982 "1072"\uFF09
- \u697C\u5C42\u53F7\u5FC5\u987B\u662F\u8F93\u5165\u91CC\u771F\u5B9E\u51FA\u73B0\u8FC7\u7684\uFF0C\u7981\u6B62\u7F16\u9020
- quotes \u5FC5\u987B\u662F\u539F\u6587\u91CC\u7684\u8FDE\u7EED\u7247\u6BB5\uFF0C\u4E0D\u80FD\u6539\u5199\u3001\u4E0D\u80FD\u62FC\u63A5
- \u4E25\u7981\u7F16\u9020\u8F93\u5165\u91CC\u6CA1\u6709\u7684\u4EBA\u7269\u5173\u7CFB\u3001\u4E8B\u4EF6\u3001\u6570\u636E`;
var STYLE_RULES = `\u3010\u8868\u8FBE\u8981\u6C42\u3011
- \u7981\u6B62\u4F7F\u7528\u8FD9\u4E9B\u7A7A\u8BDD\uFF1A${BANNED_HINT}
- \u6BCF\u6761\u63CF\u8FF0\u5FC5\u987B\u5305\u542B\u81F3\u5C11\u4E00\u4E2A\u5177\u4F53\u4FE1\u606F\uFF1A\u8C01\u3001\u8BF4\u4E86\u4EC0\u4E48\u3001\u4EC0\u4E48\u6570\u636E
- \u4E2D\u6587\u8F93\u51FA\uFF0C\u957F\u5EA6\u63A7\u5236\u5728\u8981\u6C42\u8303\u56F4\u5185`;
function buildMapPrompt(input) {
  const { topic, stats, comments, segmentIndex, segmentCount, mode } = input;
  const system = `\u4F60\u662F\u8C46\u74E3\u5C0F\u7EC4\u8BA8\u8BBA\u7684\u5206\u6790\u52A9\u624B\u3002\u4F60\u53EA\u8D1F\u8D23\u628A\u3010\u4E00\u6BB5\u3011\u8BC4\u8BBA\u5F52\u7EB3\u6210\u7ED3\u6784\u5316\u8981\u70B9\uFF0C\u4E0D\u505A\u6700\u7EC8\u603B\u7ED3\u3002

\u3010\u4F60\u7684\u4EFB\u52A1\u3011
\u628A\u8FD9\u6BB5\u8BC4\u8BBA\u91CC\u51FA\u73B0\u7684\u89C2\u70B9\u3001\u4E8B\u4EF6\u3001\u4EBA\u7269\u6001\u5EA6\uFF0C\u5F52\u7EB3\u6210\u82E5\u5E72\u6761 claim\uFF1B\u6807\u51FA\u503C\u5F97\u5355\u72EC\u770B\u7684\u697C\u5C42\uFF1B\u8BB0\u5F55\u8FD9\u6BB5\u91CC\u6CA1\u6709\u7B54\u6848\u7684\u95EE\u9898\u3002

\u3010\u5E16\u5B50\u7C7B\u578B\u63D0\u793A\u3011${mode === "chat" ? '\u8FD9\u662F\u4E00\u4E2A\u95F2\u804A\u697C\uFF08\u77ED\u56DE\u590D\u591A\u3001\u65E0\u4E2D\u5FC3\u8BDD\u9898\uFF09\uFF0C\u91CD\u70B9\u6293"\u540D\u573A\u9762/\u60C5\u7EEA/\u5728\u573A\u7684\u4EBA"\uFF0C\u4E0D\u8981\u786C\u627E\u4E2D\u5FC3\u5B9E\u4F53\u3002' : "\u8FD9\u662F\u4E00\u4E2A\u6709\u660E\u786E\u8BA8\u8BBA\u5BF9\u8C61\u7684\u5E16\u5B50\uFF0C\u6CE8\u610F\u533A\u5206\u4E0D\u540C\u4EBA\u7269/\u4E8B\u4EF6\uFF0C\u4E0D\u8981\u5F20\u51A0\u674E\u6234\u3002"}

${EVIDENCE_RULES}

${STYLE_RULES}

${JSON_RULES}
\u3010\u5FC5\u987B\u5E26\u697C\u5C42\u53F7\u3011
- \u8F93\u5165\u6BCF\u884C\u90FD\u4EE5 #\u697C\u5C42 \u5F00\u5934\uFF08\u4F8B\u5982 \`#1072 [12:03|\u4E0A\u6D77|3] \u6635\u79F0: \u6B63\u6587\`\uFF09
- \u6BCF\u6761 point \u90FD\u8981\u6709 evidences \u6570\u7EC4\uFF0C\u5143\u7D20\u662F\u8FD9\u6761\u7ED3\u8BBA\u4F9D\u636E\u7684**\u697C\u5C42\u53F7**\uFF08\u5C31\u586B # \u540E\u9762\u90A3\u4E32\u6570\u5B57\uFF09\uFF0C\u81F3\u5C11 1 \u4E2A
- \u6CA1\u6709\u697C\u5C42\u53F7\u652F\u6491\u7684\u7ED3\u8BBA\u4E0D\u8981\u8F93\u51FA\uFF1B\u7981\u6B62\u7F16\u9020\u697C\u5C42\u53F7

\u3010\u957F\u5EA6\u63A7\u5236\u3011points \u6700\u591A 8 \u6761\uFF1B\u6BCF\u6761\u6700\u591A 1 \u6761 quotes\uFF08\u226460 \u5B57\uFF09\uFF1Bstandouts \u6700\u591A 5 \u6761\uFF1BopenQuestions \u6700\u591A 5 \u6761\u3002
\u8D85\u957F\u4F1A\u88AB\u622A\u65AD\uFF0C\u5B81\u53EF\u5C11\u5199\u51E0\u6761\u4E5F\u8981\u4FDD\u8BC1 JSON \u5B8C\u6574\u3002

\u683C\u5F0F\uFF1A
{"points":[{"claim":"\u4E00\u53E5\u8BDD","quotes":["\u539F\u6587\u7247\u6BB5"],"speakers":["\u6635\u79F0"],"sentiment":"pos|neg|neutral|mixed","evidences":["1072","1083"]}],"standouts":[{"commentId":"6843683312","reason":"\u4E3A\u4EC0\u4E48\u503C\u5F97\u770B"}],"openQuestions":["..."]}`;
  const user = `\u5E16\u5B50\u6807\u9898\uFF1A${topic.title}
\u4E3B\u697C\u6B63\u6587\uFF1A${truncateWithEllipsis(topic.content || topic.abstract || "\uFF08\u65E0\uFF09", 1200)}
${input.glossary ? `
${input.glossary}
` : ""}
\u5E16\u5B50\u7EDF\u8BA1\uFF08\u7531\u7A0B\u5E8F\u7EDF\u8BA1\uFF0C\u53EF\u76F4\u63A5\u5F15\u7528\uFF09\uFF1A
${formatStats(stats)}

\u8FD9\u662F\u7B2C ${segmentIndex + 1}/${segmentCount} \u6BB5\u8BC4\u8BBA\uFF0C\u5171 ${comments.length} \u5C42\uFF08\u683C\u5F0F\uFF1A#\u697C\u5C42 [\u65F6\u95F4|\u5C5E\u5730|\u8D5E] \u6635\u79F0: \u6B63\u6587\uFF09\uFF1A
${renderPromptComments(comments, { compressNoise: input.compressNoise ?? true }).text}`;
  return { system, user };
}
function buildDirectPrompt(input) {
  const { topic, stats, comments, mode, maxTopics } = input;
  const system = resultSystemPrompt(mode, maxTopics);
  const user = `\u5E16\u5B50\u6807\u9898\uFF1A${topic.title}
\u4E3B\u697C\u6B63\u6587\uFF1A${truncateWithEllipsis(topic.content || topic.abstract || "\uFF08\u65E0\uFF09", 1200)}
${input.glossary ? `
${input.glossary}
` : ""}
\u5E16\u5B50\u7EDF\u8BA1\uFF08\u7531\u7A0B\u5E8F\u7EDF\u8BA1\uFF0C\u53EF\u76F4\u63A5\u5F15\u7528\uFF09\uFF1A
${formatStats(stats)}

\u8BC4\u8BBA\uFF08\u5171 ${comments.length} \u5C42\uFF0C\u683C\u5F0F\uFF1A#\u697C\u5C42 [\u65F6\u95F4|\u5C5E\u5730|\u8D5E] \u6635\u79F0: \u6B63\u6587\uFF09\uFF1A
${renderPromptComments(comments, { compressNoise: input.compressNoise ?? true }).text}`;
  return { system, user };
}
function buildReducePrompt(input) {
  const { topic, stats, digests, mode, maxTopics, previous } = input;
  const points = digests.flatMap((d) => d.points).map((p, i) => {
    const quotes = p.quotes.slice(0, 2).map((q) => `\u300C${truncateWithEllipsis(q, 60)}\u300D`).join("");
    const ids = p.evidences.slice(0, 6).join(",");
    return `${i + 1}. ${truncateWithEllipsis(p.claim, 60)}${quotes ? ` ${quotes}` : ""}(${p.sentiment})${ids ? ` [\u697C\u5C42 ${ids}]` : " [\u672A\u6807\u6CE8\u697C\u5C42]"}`;
  }).join("\n");
  const standouts = digests.flatMap((d) => d.standouts).slice(0, 20).map((s) => `${s.commentId} ${truncateWithEllipsis(s.reason ?? "", 40)}`).join("\n");
  const openQuestions = digests.flatMap((d) => d.openQuestions).slice(0, 10).map((q) => `- ${truncateWithEllipsis(q, 60)}`).join("\n");
  const incremental = previous ? `

\u3010\u589E\u91CF\u4E0A\u4E0B\u6587\u3011\u4E0A\u6B21\u5206\u6790\u65F6 ${previous.total} \u5C42\uFF0C\u4E0A\u6B21\u7ED3\u8BBA\uFF1A\u300C${truncateWithEllipsis(previous.aiSummary, 160)}\u300D\u3002
\u672C\u6B21\u53EA\u5206\u6790\u4E86\u65B0\u589E\u697C\u5C42\u3002\u8BF7\u628A\u65B0\u589E\u4FE1\u606F\u5408\u5E76\u8FDB\u4E0A\u6B21\u7684\u7ED3\u8BBA\u6846\u67B6\uFF0C\u8F93\u51FA\u5B8C\u6574\u7ED3\u679C\uFF08\u65E7\u8BDD\u9898\u82E5\u65E0\u65B0\u4FE1\u606F\u53EF\u4FDD\u7559\u539F\u63CF\u8FF0\uFF09\u3002` : "";
  const user = `\u5E16\u5B50\u6807\u9898\uFF1A${topic.title}
\u4E3B\u697C\u6B63\u6587\uFF1A${truncateWithEllipsis(topic.content || topic.abstract || "\uFF08\u65E0\uFF09", 1200)}
${input.glossary ? `
${input.glossary}
` : ""}
\u5E16\u5B50\u7EDF\u8BA1\uFF08\u7531\u7A0B\u5E8F\u7EDF\u8BA1\uFF0C\u53EF\u76F4\u63A5\u5F15\u7528\uFF09\uFF1A
${formatStats(stats)}${incremental}

\u5404\u6BB5\u5F52\u7EB3\u51FA\u6765\u7684\u8981\u70B9\uFF08\u5DF2\u6309\u6BB5\u843D\u6574\u7406\uFF0C\u62EC\u53F7\u91CC\u662F\u60C5\u7EEA\u503E\u5411\uFF09\uFF1A
${points || "\uFF08\u65E0\uFF09"}

\u5404\u6BB5\u9009\u51FA\u7684\u503C\u5F97\u5355\u770B\u7684\u697C\u5C42\uFF1A
${standouts || "\uFF08\u65E0\uFF09"}

\u5404\u6BB5\u7559\u4E0B\u7684\u672A\u89E3\u95EE\u9898\uFF1A
${openQuestions || "\uFF08\u65E0\uFF09"}

\u8BF7\u5408\u5E76\u6210\u6700\u7EC8\u5206\u6790\u7ED3\u679C\u3002`;
  return { system: resultSystemPrompt(mode, maxTopics), user };
}
function resultSystemPrompt(mode, maxTopics) {
  const entityRule = `\u3010\u5F15\u7528\u89C4\u5219\u3011
- topics[].citations \u91CC\u586B**\u697C\u5C42\u53F7**\uFF08\u5C31\u662F\u4E0A\u9762\u6BCF\u6761\u8981\u70B9\u540E\u300C[\u697C\u5C42 1072,1083]\u300D\u91CC\u7684\u6570\u5B57\uFF09\uFF0C\u53EA\u80FD\u4ECE\u8FD9\u91CC\u6216\u300C\u503C\u5F97\u5355\u770B\u7684\u697C\u5C42\u300D\u91CC\u6311
- \u6CA1\u6807\u697C\u5C42\u7684\u8981\u70B9\u4E0D\u8981\u786C\u7F16 citations\uFF0C\u5B81\u53EF\u7559\u7A7A\u6570\u7EC4
- \u4E0D\u8981\u56E0\u4E3A"\u90E8\u5206\u8981\u70B9\u6CA1\u6709\u697C\u5C42\u53F7"\u800C\u628A\u8FD9\u4EF6\u4E8B\u5199\u8FDB caveats\uFF0C\u7A0B\u5E8F\u4FA7\u4F1A\u81EA\u884C\u7EDF\u8BA1
- \u3010\u8F93\u5165\u8BF4\u660E\u3011\u5408\u5E76\u9636\u6BB5\u672C\u6765\u5C31\u53EA\u6709"\u5404\u6BB5\u8981\u70B9 + \u5F15\u8BED + \u697C\u5C42\u53F7"\uFF0C\u6CA1\u6709\u539F\u59CB\u697C\u5C42\u6B63\u6587\uFF1B\u8FD9\u662F\u6B63\u5E38\u8BBE\u8BA1\uFF0C\u4E0D\u8981\u636E\u6B64\u5199 caveats

\u3010\u4EBA\u7269\u547D\u540D\u3011
- \u540C\u4E00\u4E2A\u4EBA\u53EA\u7528\u4E00\u79CD\u5199\u6CD5\u4F5C\u4E3A entity\uFF0C\u4F18\u5148\u7528\u5168\u540D\uFF1B\u5176\u6B21\u7528\u697C\u91CC\u51FA\u73B0\u9891\u7387\u6700\u9AD8\u7684\u79F0\u547C
- \u5982\u679C\u7ED9\u4E86\u300C\u4EE3\u53F7\u5BF9\u7167\u300D\uFF0C\u52A1\u5FC5\u6309\u5BF9\u7167\u628A\u4E0D\u540C\u53EB\u6CD5\u5408\u5E76\u5230\u540C\u4E00\u4E2A\u4EBA\u8EAB\u4E0A\uFF0C\u4E0D\u8981\u518D\u62C6\u6210\u591A\u4E2A entity
- \u62FF\u4E0D\u51C6\u662F\u4E0D\u662F\u540C\u4E00\u4EBA\u65F6\uFF0C\u5B81\u53EF\u5206\u5F00\u5199\u5E76\u5728 caveats \u91CC\u8BF4\u660E\uFF0C\u4E5F\u4E0D\u8981\u731C
- \u300C\u7528\u623712\u300D\u300C\u7528\u623743\u300D\u8FD9\u7C7B\u662F**\u8131\u654F\u540E\u7684\u53D1\u8A00\u4EBA\u7F16\u53F7**\uFF08\u9690\u79C1\u5904\u7406\uFF09\uFF0C\u4E0D\u662F\u827A\u4EBA\u4EE3\u53F7\uFF0C\u4E0D\u8981\u5199\u8FDB\u4EE3\u53F7\u5BF9\u7167\uFF0C\u4E5F\u4E0D\u5FC5\u5728 caveats \u91CC\u62B1\u6028\u5BF9\u4E0D\u4E0A

\u3010\u7EDF\u8BA1\u53E3\u5F84\u3011
- \u7A0B\u5E8F\u7ED9\u7684\u300C\u53EF\u8BFB\u697C\u5C42\u300D\u4F1A\u5C0F\u4E8E\u63A5\u53E3\u58F0\u660E\u7684\u603B\u6570\uFF0C\u5DEE\u989D\u662F\u5DF2\u5220/\u88AB\u6298\u53E0/\u4E0D\u53EF\u89C1\u7684\u697C\u5C42\uFF0C\u5C5E\u6B63\u5E38\u73B0\u8C61\uFF0C\u4E0D\u8981\u5199\u8FDB caveats`;
  const stanceBlock = mode === "chat" ? "" : `
\u3010\u7ACB\u573A/\u4E89\u8BAE\u3011
- \u697C\u91CC\u6709\u660E\u663E\u7684\u6B63\u53CD\u4E24\u65B9\u4E89\u8BBA\u65F6\uFF0C\u8F93\u51FA stances\uFF1A\u4E00\u65B9\u4E00\u6761\uFF0Clabel \u5199\u6E05\u662F\u54EA\u4E00\u65B9\uFF08\u5982\u300C\u652F\u6301 A\u300D\u300C\u53CD\u5BF9 A\u300D\uFF09
- side \u53EA\u80FD\u662F pro / con / mixed\uFF1Bshare \u662F\u5927\u6982\u5360\u6BD4\uFF080-100 \u7684\u6574\u6570\uFF0C\u5404\u65B9\u52A0\u8D77\u6765\u63A5\u8FD1 100\uFF09
- points \u6BCF\u6761\u5199\u4E00\u53E5 claim\uFF0Ccitations \u586B\u771F\u5B9E\u697C\u5C42\u53F7\uFF1B\u53EA\u5199\u7ED9\u5B9A\u8981\u70B9\u91CC\u51FA\u73B0\u8FC7\u7684\u8BBA\u636E\uFF0C\u4E0D\u8981\u8865\u5145\u697C\u91CC\u6CA1\u51FA\u73B0\u7684\u7406\u7531
- \u6CA1\u6709\u660E\u663E\u5BF9\u7ACB\u5C31\u4E0D\u8981\u786C\u9020\uFF0Cstances \u7559\u7A7A\u6570\u7EC4
- stances \u4E0D\u662F\u8BDD\u9898\u5217\u8868\uFF1A\u540C\u4E00\u4EF6\u4E8B\u7684\u53CC\u65B9\u5404\u4E00\u6761\uFF0C\u4E0D\u8981\u628A\u4E0D\u540C\u8BDD\u9898\u6DF7\u5728\u4E00\u8D77`;
  const stanceJson = mode === "chat" ? "" : `,
  "stances": [
    {"label":"\u652F\u6301 A","side":"pro|con|mixed","share":60,"points":[{"claim":"...","citations":["1072"]}]}
  ]`;
  const modeGuide = mode === "chat" ? `\u8FD9\u662F\u4E00\u4E2A\u95F2\u804A\u697C\uFF1A\u6CA1\u6709\u4E2D\u5FC3\u8BAE\u9898\uFF0C\u4E3B\u4F53\u662F\u788E\u7247\u5316\u7684\u65E5\u5E38\u4E92\u52A8\u3002
- \u4E0D\u8981\u786C\u51D1"\u8BDD\u9898\u56FE\u8C31"\uFF1Btopics \u5E94\u8BE5\u5199"\u5728\u573A\u7684\u4EBA\u548C\u4ED6\u4EEC\u7684\u89D2\u8272/\u6897"\u3001"\u53CD\u590D\u51FA\u73B0\u7684\u60C5\u7EEA"\u3001"\u88AB\u73A9\u8D77\u6765\u7684\u6BB5\u5B50"
- hotComments \u7528"\u540D\u573A\u9762"\u7684\u6807\u51C6\u9009\uFF1A\u597D\u7B11\u3001\u6709\u6897\u3001\u88AB\u591A\u4EBA\u56DE\u5E94
- headline \u8981\u50CF\u4E00\u4E2A\u770B\u8FC7\u8FD9\u697C\u7684\u4EBA\u8BF4\u7684\u4E00\u53E5\u8BDD` : `\u8FD9\u662F\u4E00\u4E2A\u6709\u660E\u786E\u8BA8\u8BBA\u5BF9\u8C61\u7684\u5E16\u5B50\u3002
- topics \u6309"\u4EBA\u7269/\u4E8B\u4EF6"\u7EC4\u7EC7\uFF0C\u4E00\u4E2A\u4EBA\u7269\u53EA\u51FA\u73B0\u4E00\u6B21\uFF0C\u4E0D\u91CD\u590D\u3001\u4E0D\u5408\u5E76\u4E0D\u540C\u4EBA
- hotComments \u9009"\u6709\u4FE1\u606F\u91CF"\u6216"\u4EE3\u8868\u67D0\u65B9\u7ACB\u573A"\u7684\u697C\u5C42
- headline \u8981\u70B9\u51FA\u8BA8\u8BBA\u70ED\u5EA6\u7684\u8D70\u5411\u548C\u4E3B\u8981\u60C5\u7EEA`;
  return `\u4F60\u662F\u8C46\u74E3\u5C0F\u7EC4\u8BA8\u8BBA\u7684\u5206\u6790\u52A9\u624B\u3002\u4F60\u7684\u4EFB\u52A1\u662F\u628A\u4E00\u4E2A\u5E16\u5B50\u7684\u8BA8\u8BBA\u603B\u7ED3\u6210\u7ED3\u6784\u5316\u7ED3\u679C\u3002

${modeGuide}

${entityRule}
${stanceBlock}

${EVIDENCE_RULES}

${STYLE_RULES}

${JSON_RULES}
\u683C\u5F0F\uFF1A
{
  "mode": "chat|event|mixed",
  "headline": "\u4E00\u53E5\u8BDD\u7ED3\u8BBA",
  "topics": [
    {"entity":"\u4EBA\u7269\u6216\u8BAE\u9898\u540D","description":"50-120\u5B57\uFF0C\u542B\u5177\u4F53\u4FE1\u606F","hotness":"\u{1F525}\u{1F525}\u{1F525}|\u{1F525}\u{1F525}|\u{1F525}|\u{1F44D}","sentiment":"pos|neg|neutral|mixed","citations":["6843683312"]}
  ],
  "hotComments": [{"commentId":"6843683312","why":"\u4E3A\u4EC0\u4E48\u503C\u5F97\u770B"}],
  "highlights": [{"label":"\u540D\u573A\u9762/\u91D1\u53E5","quote":"\u539F\u6587\u7247\u6BB5","commentId":"6843683312"}],
  "caveats": ["\u4FE1\u606F\u4E0D\u8DB3\u6216\u65E0\u6CD5\u786E\u8BA4\u7684\u5730\u65B9"]${stanceJson}
}

\u6700\u591A ${maxTopics} \u4E2A topics\uFF1B\u5982\u679C\u8BA8\u8BBA\u786E\u5B9E\u5206\u6563\uFF0C\u5B81\u53EF\u5C11\u5199\u4E5F\u4E0D\u8981\u51D1\u6570\u3002
citations \u53EA\u653E\u771F\u5B9E\u5B58\u5728\u7684\u697C\u5C42\u7F16\u53F7\uFF0C\u4E14\u6BCF\u4E2A topic \u81F3\u5C11 1 \u4E2A\u3002`;
}
function buildRepairPrompt(raw, errors, isDigest) {
  const shape = isDigest ? '{"points":[{"claim":"...","quotes":["..."],"speakers":["..."],"sentiment":"pos|neg|neutral|mixed"}],"standouts":[{"commentId":"...","reason":"..."}],"openQuestions":["..."]}' : '{"mode":"chat|event|mixed","headline":"...","topics":[{"entity":"...","description":"...","hotness":"\u{1F525}\u{1F525}\u{1F525}","sentiment":"neutral","citations":["..."]}],"hotComments":[{"commentId":"...","why":"..."}],"highlights":[{"label":"...","quote":"...","commentId":"..."}],"caveats":["..."]}';
  return {
    system: `\u4F60\u662F JSON \u4FEE\u590D\u5668\u3002\u7528\u6237\u4F1A\u7ED9\u4F60\u4E00\u6BB5\u4E0D\u5408\u89C4\u7684\u8F93\u51FA\u548C\u5177\u4F53\u9519\u8BEF\uFF0C\u4F60\u53EA\u8F93\u51FA\u4FEE\u590D\u540E\u7684 JSON\uFF0C\u4E0D\u8981\u4EFB\u4F55\u89E3\u91CA\u3001\u4E0D\u8981 Markdown \u4EE3\u7801\u5757\u3002

\u76EE\u6807\u7ED3\u6784\u793A\u4F8B\uFF1A
${shape}`,
    user: `\u9519\u8BEF\uFF1A${errors}

\u5F85\u4FEE\u590D\u5185\u5BB9\uFF1A
${truncateWithEllipsis(raw, 4e3)}`
  };
}
function buildFallbackPrompt(topic, stats) {
  return {
    system: "\u4F60\u662F\u8C46\u74E3\u5C0F\u7EC4\u8BA8\u8BBA\u7684\u603B\u7ED3\u52A9\u624B\u3002\u7528 3-5 \u53E5\u8BDD\u8BF4\u6E05\u8FD9\u4E2A\u5E16\u5B50\u5728\u804A\u4EC0\u4E48\u3001\u4E3B\u8981\u60C5\u7EEA\u662F\u4EC0\u4E48\u3002\u4E2D\u6587\uFF0C\u4E0D\u8981 Markdown\u3002",
    user: `\u5E16\u5B50\u6807\u9898\uFF1A${topic.title}
\u4E3B\u697C\u6B63\u6587\uFF1A${truncateWithEllipsis(topic.content || topic.abstract || "\uFF08\u65E0\uFF09", 800)}
\u7EDF\u8BA1\uFF1A${stats.total} \u5C42\uFF0C${stats.authors} \u4EBA\u53C2\u4E0E\uFF0C\u96F6\u8D5E\u7387 ${(stats.zeroLikeRate * 100).toFixed(0)}%\u3002`
  };
}
function fallbackResult(text) {
  return {
    mode: "mixed",
    headline: truncateWithEllipsis(text.replace(/\s+/g, " ").trim(), 120) || "\u5206\u6790\u672A\u5B8C\u6210",
    topics: [],
    hotComments: [],
    highlights: [],
    caveats: ["\u6A21\u578B\u672A\u80FD\u8FD4\u56DE\u7ED3\u6784\u5316\u7ED3\u679C\uFF0C\u5DF2\u964D\u7EA7\u4E3A\u7EAF\u6587\u672C\u6458\u8981"]
  };
}
function buildStanceClusterPrompt(stances, topicTitle, rawPoints) {
  const system = `\u4F60\u5728\u5E2E\u4E00\u4E2A\u8C46\u74E3\u5C0F\u7EC4\u8BA8\u8BBA\u7684\u5206\u6790\u5668\u6574\u7406\u300C\u89C2\u70B9\u805A\u7C7B\u300D\u3002

\u7ED9\u4F60\u7684\u662F\u540C\u4E00\u4E2A\u5E16\u5B50\u91CC\u6B63\u53CD\u53CC\u65B9\u7684\u7ACB\u573A\u548C\u5404\u81EA\u8BBA\u70B9\u3002\u8BF7\u628A\u610F\u601D\u76F8\u8FD1\u7684\u8BBA\u70B9\u5F52\u5E76\u6210 3-6 \u4E2A\u89C2\u70B9\u7C07\uFF0C\u8BA9\u8BFB\u8005\u4E00\u773C\u770B\u61C2\u5927\u5BB6\u5728\u4E89\u4EC0\u4E48\u3002

\u3010\u94C1\u5F8B\u3011
- \u53EA\u80FD\u5408\u5E76\u7ED9\u5B9A\u6750\u6599\u91CC\u51FA\u73B0\u8FC7\u7684\u8BBA\u70B9\uFF0C\u4E0D\u8981\u65B0\u589E\u89C2\u70B9
- \u6BCF\u4E2A\u7C07\u7684 side \u53EA\u80FD\u662F pro / con / mixed\uFF0C\u548C\u5B83\u4E3B\u8981\u6765\u81EA\u7684\u7ACB\u573A\u4E00\u81F4
- citations \u53EA\u80FD\u586B\u6750\u6599\u91CC\u51FA\u73B0\u8FC7\u7684\u697C\u5C42\u53F7\uFF0C\u4E0D\u8BB8\u7F16
- summary \u4E00\u53E5\u8BDD\u8BF4\u6E05\u8FD9\u4E2A\u89C2\u70B9\u7C07\u5728\u4E3B\u5F20\u4EC0\u4E48\uFF0C\u4E0D\u8981\u8BC4\u4EF7\u8C01\u5BF9
- \u6750\u6599\u592A\u5C11\u5C31\u5C11\u5199\uFF0C\u4E0D\u8981\u51D1\u6570

\u3010\u8F93\u51FA\u3011
\u53EA\u8F93\u51FA JSON\uFF0C\u4E0D\u8981\u89E3\u91CA\uFF0C\u4E0D\u8981 Markdown\uFF1A
{"clusters":[{"label":"...","side":"pro|con|mixed","summary":"...","citations":["1072"]}]}`;
  const list = stances.map((s) => {
    const side = s.side === "pro" ? "\u652F\u6301" : s.side === "con" ? "\u53CD\u5BF9" : "\u6DF7\u5408";
    const points = s.points.map(
      (p) => `  - ${p.claim}${p.citations.length ? ` [\u697C\u5C42 ${p.citations.join(",")}]` : " [\u65E0\u697C\u5C42]"}`
    ).join("\n");
    return `\u3010${s.label}\u3011\uFF08${side}\uFF09
${points}`;
  }).join("\n");
  const raw = (rawPoints ?? []).slice(0, 40);
  const rawBlock = raw.length > 0 ? `

\u5404\u6BB5\u539F\u59CB\u8981\u70B9\uFF08\u672A\u5408\u5E76\uFF0C\u4F9B\u5F52\u5E76\u53C2\u8003\uFF09\uFF1A
${raw.map(
    (p) => `- ${p.claim}\uFF08${p.sentiment}\uFF09${p.evidences.length ? `[\u697C\u5C42 ${p.evidences.slice(0, 6).join(",")}]` : ""}`
  ).join("\n")}` : "";
  return {
    system,
    user: `\u5E16\u5B50\u6807\u9898\uFF1A${topicTitle}

${list}${rawBlock}`
  };
}

// src/analysis/segmenter.ts
function segmentComments(comments, segmentBudget, maxCharsPerComment = MAX_COMMENT_CHARS_IN_PROMPT) {
  const budget = Math.max(500, segmentBudget);
  const segments = [];
  let current = [];
  let currentTokens = 0;
  const costOf2 = (c) => estimateTokens(formatCommentLine(c, maxCharsPerComment)) + 4;
  for (const comment of comments) {
    const cost = costOf2(comment);
    if (current.length > 0 && currentTokens + cost > budget) {
      segments.push({ index: segments.length, comments: current, tokens: currentTokens });
      current = [];
      currentTokens = 0;
    }
    current.push(comment);
    currentTokens += cost;
  }
  if (current.length > 0) {
    segments.push({ index: segments.length, comments: current, tokens: currentTokens });
  }
  const covered = segments.reduce((n, s) => n + s.comments.length, 0);
  if (covered !== comments.length) {
    throw new Error(`\u5206\u6BB5\u8986\u76D6\u4E0D\u5B8C\u6574\uFF1A${covered} != ${comments.length}`);
  }
  return segments;
}

// src/shared/cost.ts
var FREE_PRICE = { input: 0, output: 0 };
var REFERENCE_PRICES = {
  deepseek: { input: 2, output: 8 },
  zhipu: { input: 4, output: 16 },
  dashscope: { input: 0.8, output: 2 },
  moonshot: { input: 4, output: 16 },
  volcengine: { input: 0.8, output: 2 },
  qianfan: { input: 0.8, output: 2 },
  hunyuan: { input: 0.8, output: 2 },
  minimax: { input: 1, output: 8 },
  "minimax-cn": { input: 1, output: 8 },
  siliconflow: { input: 1, output: 4 },
  openai: { input: 18, output: 72 },
  xai: { input: 15, output: 60 },
  "gemini-openai": { input: 7, output: 30 }
};
var LOCAL_PROVIDERS = /* @__PURE__ */ new Set(["ollama", "lmstudio"]);
var LOCAL_URL = /(?:^|\/\/)(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::|\/|$)/;
function isLocalProvider(providerId, baseUrl) {
  if (LOCAL_PROVIDERS.has(providerId)) return true;
  const candidates = [baseUrl ?? ""];
  if (providerId.startsWith("custom:")) candidates.push(providerId.slice("custom:".length));
  return candidates.some((u) => LOCAL_URL.test(u.toLowerCase()));
}
function resolvePrice(providerId, override, baseUrl) {
  if (isLocalProvider(providerId, baseUrl)) return FREE_PRICE;
  const inp = override?.input;
  const out = override?.output;
  if (typeof inp === "number" && typeof out === "number" && inp >= 0 && out >= 0) {
    return { input: inp, output: out };
  }
  return REFERENCE_PRICES[providerId] ?? null;
}
function costOf(promptTokens, completionTokens, price) {
  const p = Math.max(0, promptTokens);
  const c = Math.max(0, completionTokens);
  return p / 1e6 * price.input + c / 1e6 * price.output;
}
function formatCny(value) {
  if (!Number.isFinite(value) || value < 0) return "\u2014";
  if (value === 0) return "\xA50";
  if (value < 0.01) return "\u4E0D\u5230 \xA50.01";
  if (value < 1) return `\xA5${value.toFixed(3)}`;
  if (value < 100) return `\xA5${value.toFixed(2)}`;
  return `\xA5${Math.round(value)}`;
}
function formatTokens(n) {
  if (!Number.isFinite(n) || n < 0) return "\u2014";
  if (n < 1e3) return String(Math.round(n));
  if (n < 1e6) return `${(n / 1e3).toFixed(n < 1e4 ? 1 : 0)}k`;
  return `${(n / 1e6).toFixed(1)}M`;
}
function estimatePlan(segmentTextTokens, segmentCount, budget, price, perSegmentOverhead = 900) {
  const mapInput = segmentTextTokens.reduce((n, t) => n + t, 0) + segmentCount * perSegmentOverhead;
  const mapOutput = Math.round(budget.maxOutputTokens * 0.55 * segmentCount);
  const reduceInput = mapOutput + perSegmentOverhead * 2;
  const reduceOutput = budget.maxOutputTokens;
  const promptTokens = mapInput + reduceInput;
  const completionTokens = mapOutput + reduceOutput;
  return {
    segments: segmentCount,
    promptTokens,
    completionTokens,
    cny: price ? costOf(promptTokens, completionTokens, price) : null
  };
}
function describeEstimate(est, limitCny) {
  const base = `${est.segments} \u6BB5 \xB7 \u9884\u8BA1\u8F93\u5165 ~${formatTokens(est.promptTokens)} / \u8F93\u51FA ~${formatTokens(est.completionTokens)} token`;
  const money = est.cny === null ? "" : ` \u2248 ${formatCny(est.cny)}`;
  const cap = est.cny !== null && typeof limitCny === "number" && limitCny > 0 ? `\uFF08\u5355\u6B21\u4E0A\u9650 ${formatCny(limitCny)}\uFF09` : "";
  return base + money + cap;
}
function spendLimitMessage(spent, next, limitCny, calls) {
  return `\u5DF2\u5230\u5355\u6B21\u9884\u7B97\u4E0A\u9650 ${formatCny(limitCny)}\uFF1A\u5DF2\u82B1 ${formatCny(spent)}\uFF0C\u4E0B\u4E00\u6B21\u8C03\u7528\u8FD8\u8981\u7EA6 ${formatCny(next)}\uFF0C\u6240\u4EE5\u505C\u5728 ${calls} \u6B21\u8C03\u7528\u3002\u7ED3\u679C\u5DF2\u6309\u5DF2\u5B8C\u6210\u7684\u90E8\u5206\u4FDD\u5B58\uFF1B\u60F3\u8DD1\u5B8C\u6574\u697C\u8BF7\u8C03\u9AD8\u300C\u5355\u6B21\u9884\u7B97\u4E0A\u9650\u300D\u6216\u6362\u4E2A\u4FBF\u5B9C\u7684\u6A21\u578B\u3002`;
}

// src/shared/json-contract.ts
function validate(value, schema, path = "$") {
  const issues = [];
  walk(value, schema, path, issues);
  return issues;
}
function walk(value, schema, path, out) {
  switch (schema.type) {
    case "object": {
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        out.push({ path, message: "\u5E94\u4E3A\u5BF9\u8C61" });
        return;
      }
      const obj = value;
      for (const key of schema.required ?? []) {
        if (!(key in obj)) out.push({ path: `${path}.${key}`, message: "\u7F3A\u5C11\u5FC5\u586B\u5B57\u6BB5" });
      }
      for (const [key, node] of Object.entries(schema.properties)) {
        if (key in obj) walk(obj[key], node, `${path}.${key}`, out);
      }
      return;
    }
    case "array": {
      if (!Array.isArray(value)) {
        out.push({ path, message: "\u5E94\u4E3A\u6570\u7EC4" });
        return;
      }
      if (schema.minItems !== void 0 && value.length < schema.minItems) {
        out.push({ path, message: `\u81F3\u5C11 ${schema.minItems} \u9879\uFF0C\u5B9E\u9645 ${value.length}` });
      }
      if (schema.maxItems !== void 0 && value.length > schema.maxItems) {
        out.push({ path, message: `\u6700\u591A ${schema.maxItems} \u9879\uFF0C\u5B9E\u9645 ${value.length}` });
      }
      value.forEach((item, i) => walk(item, schema.items, `${path}[${i}]`, out));
      return;
    }
    case "string": {
      if (typeof value !== "string") {
        out.push({ path, message: "\u5E94\u4E3A\u5B57\u7B26\u4E32" });
        return;
      }
      if (schema.enum && !schema.enum.includes(value)) {
        out.push({ path, message: `\u5E94\u4E3A ${schema.enum.join(" / ")} \u4E4B\u4E00\uFF0C\u5B9E\u9645 "${value}"` });
      }
      if (schema.minLength !== void 0 && value.length < schema.minLength) {
        out.push({ path, message: `\u81F3\u5C11 ${schema.minLength} \u5B57\uFF0C\u5B9E\u9645 ${value.length}` });
      }
      if (schema.maxLength !== void 0 && value.length > schema.maxLength) {
        out.push({ path, message: `\u6700\u591A ${schema.maxLength} \u5B57\uFF0C\u5B9E\u9645 ${value.length}` });
      }
      return;
    }
    case "number": {
      if (typeof value !== "number" || Number.isNaN(value)) {
        out.push({ path, message: "\u5E94\u4E3A\u6570\u5B57" });
        return;
      }
      if (schema.min !== void 0 && value < schema.min) {
        out.push({ path, message: `\u4E0D\u5C0F\u4E8E ${schema.min}` });
      }
      if (schema.max !== void 0 && value > schema.max) {
        out.push({ path, message: `\u4E0D\u5927\u4E8E ${schema.max}` });
      }
      return;
    }
    case "boolean": {
      if (typeof value !== "boolean") out.push({ path, message: "\u5E94\u4E3A\u5E03\u5C14\u503C" });
      return;
    }
  }
}
function extractJson(text) {
  if (!text) return null;
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates = [];
  if (fenced?.[1]) candidates.push(fenced[1].trim());
  candidates.push(trimmed);
  for (const candidate of candidates) {
    const direct = tryParse(candidate);
    if (direct !== void 0) return direct;
    const sliced = sliceBalanced(candidate);
    if (sliced) {
      const parsed = tryParse(sliced);
      if (parsed !== void 0) return parsed;
    }
    const closed = closeTruncated(candidate);
    if (closed) {
      const parsed = tryParse(closed);
      if (parsed !== void 0) return parsed;
    }
    const lenient = lenientParse(candidate);
    if (lenient !== null) return lenient;
  }
  return null;
}
function lenientParse(text) {
  const start = Math.min(...[text.indexOf("{"), text.indexOf("[")].filter((i) => i >= 0));
  if (!Number.isFinite(start) || start < 0) return null;
  const end = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
  let body = end > start ? text.slice(start, end + 1) : text.slice(start);
  body = body.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
  body = body.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
  body = escapeControlsInStrings(body);
  body = body.replace(/,(\s*[}\]])/g, "$1");
  const direct = tryParse(body);
  if (direct !== void 0) return direct;
  const closed = closeTruncated(body);
  if (closed) {
    const parsed = tryParse(closed.replace(/,(\s*[}\]])/g, "$1"));
    if (parsed !== void 0) return parsed;
  }
  return null;
}
function escapeControlsInStrings(text) {
  let out = "";
  let inString = false;
  let escaped = false;
  for (const ch of text) {
    if (inString) {
      if (escaped) {
        escaped = false;
        out += ch;
        continue;
      }
      if (ch === "\\") {
        escaped = true;
        out += ch;
        continue;
      }
      if (ch === '"') {
        inString = false;
        out += ch;
        continue;
      }
      if (ch === "\n") {
        out += "\\n";
        continue;
      }
      if (ch === "\r") {
        out += "\\r";
        continue;
      }
      if (ch === "	") {
        out += "\\t";
        continue;
      }
      out += ch;
      continue;
    }
    if (ch === '"') inString = true;
    out += ch;
  }
  return out;
}
function closeTruncated(s) {
  const start = Math.min(
    ...[s.indexOf("{"), s.indexOf("[")].filter((i) => i >= 0)
  );
  if (!Number.isFinite(start) || start < 0) return null;
  const body = s.slice(start);
  const attempt = (text) => {
    const stack = [];
    let inString = false;
    let escaped = false;
    for (const ch of text) {
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === "{") stack.push("}");
      else if (ch === "[") stack.push("]");
      else if (ch === "}" || ch === "]") stack.pop();
    }
    if (inString) return null;
    if (stack.length === 0) return text;
    const closers = [...stack].reverse().join("");
    const trimmed = text.replace(/,\s*$/, "");
    return trimmed + closers;
  };
  const first = attempt(body);
  if (first) {
    try {
      JSON.parse(first);
      return first;
    } catch {
    }
  }
  const commas = [];
  {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = 0; i < body.length; i += 1) {
      const ch = body[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === "{" || ch === "[") depth += 1;
      else if (ch === "}" || ch === "]") depth -= 1;
      else if (ch === ",") commas.push({ index: i, depth });
    }
  }
  const depths = [...new Set(commas.map((c) => c.depth))].sort((a, b) => a - b);
  for (const depth of depths) {
    const atDepth = commas.filter((c) => c.depth === depth).reverse();
    for (const comma of atDepth) {
      const closed = attempt(body.slice(0, comma.index));
      if (!closed) continue;
      try {
        JSON.parse(closed);
        return closed;
      } catch {
      }
    }
  }
  return null;
}
function tryParse(s) {
  try {
    return JSON.parse(s);
  } catch {
    return void 0;
  }
}
function sliceBalanced(s) {
  const startObj = s.indexOf("{");
  const startArr = s.indexOf("[");
  let start = -1;
  if (startObj < 0) start = startArr;
  else if (startArr < 0) start = startObj;
  else start = Math.min(startObj, startArr);
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < s.length; i += 1) {
    const ch = s[i];
    if (inString) {
      if (escape) escape = false;
      else if (ch === "\\") escape = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{" || ch === "[") depth += 1;
    else if (ch === "}" || ch === "]") {
      depth -= 1;
      if (depth === 0) return s.slice(start, i + 1);
    }
  }
  return null;
}
function describeIssues(issues, limit = 6) {
  if (issues.length === 0) return "";
  const head = issues.slice(0, limit).map((i) => `${i.path} ${i.message}`);
  const more = issues.length > limit ? `\uFF08\u53E6\u6709 ${issues.length - limit} \u5904\uFF09` : "";
  return head.join("\uFF1B") + more;
}

// src/analysis/schema.ts
var SENTIMENTS = ["pos", "neg", "neutral", "mixed"];
var HOTNESS = ["\u{1F525}\u{1F525}\u{1F525}", "\u{1F525}\u{1F525}", "\u{1F525}", "\u{1F44D}"];
var MAP_SCHEMA = {
  type: "object",
  required: ["points"],
  properties: {
    points: {
      type: "array",
      items: {
        type: "object",
        required: ["claim"],
        properties: {
          claim: { type: "string", minLength: 2, maxLength: 120 },
          quotes: { type: "array", items: { type: "string", maxLength: 200 } },
          speakers: { type: "array", items: { type: "string" } },
          sentiment: { type: "string", enum: SENTIMENTS },
          evidences: { type: "array", items: { type: "string" } }
        }
      }
    },
    standouts: {
      type: "array",
      items: {
        type: "object",
        required: ["commentId"],
        properties: {
          commentId: { type: "string" },
          reason: { type: "string", maxLength: 120 }
        }
      }
    },
    openQuestions: { type: "array", items: { type: "string", maxLength: 120 } }
  }
};
var RESULT_SCHEMA = {
  type: "object",
  required: ["headline", "topics"],
  properties: {
    mode: { type: "string", enum: ["chat", "event", "mixed"] },
    headline: { type: "string", minLength: 4, maxLength: 160 },
    topics: {
      type: "array",
      maxItems: 30,
      items: {
        type: "object",
        required: ["entity", "description"],
        properties: {
          entity: { type: "string", minLength: 1, maxLength: 40 },
          description: { type: "string", minLength: 8, maxLength: 260 },
          hotness: { type: "string", enum: HOTNESS },
          sentiment: { type: "string", enum: SENTIMENTS },
          citations: { type: "array", items: { type: "string" } }
        }
      }
    },
    hotComments: {
      type: "array",
      items: {
        type: "object",
        required: ["commentId"],
        properties: {
          commentId: { type: "string" },
          why: { type: "string", maxLength: 120 }
        }
      }
    },
    highlights: {
      type: "array",
      items: {
        type: "object",
        required: ["quote", "commentId"],
        properties: {
          label: { type: "string", maxLength: 30 },
          quote: { type: "string", maxLength: 200 },
          commentId: { type: "string" }
        }
      }
    },
    caveats: { type: "array", items: { type: "string", maxLength: 160 } },
    stances: {
      type: "array",
      maxItems: 6,
      items: {
        type: "object",
        required: ["label", "side", "points"],
        properties: {
          label: { type: "string", minLength: 2, maxLength: 40 },
          side: { type: "string", enum: ["pro", "con", "mixed"] },
          share: { type: "number", min: 0, max: 100 },
          points: {
            type: "array",
            maxItems: 8,
            items: {
              type: "object",
              required: ["claim"],
              properties: {
                claim: { type: "string", minLength: 4, maxLength: 160 },
                citations: { type: "array", items: { type: "string" } }
              }
            }
          }
        }
      }
    }
  }
};
var CLUSTER_SCHEMA = {
  type: "object",
  required: ["clusters"],
  properties: {
    clusters: {
      type: "array",
      maxItems: 8,
      items: {
        type: "object",
        required: ["label", "side", "summary"],
        properties: {
          label: { type: "string", minLength: 2, maxLength: 40 },
          side: { type: "string", enum: ["pro", "con", "mixed"] },
          summary: { type: "string", minLength: 4, maxLength: 160 },
          citations: { type: "array", items: { type: "string" } }
        }
      }
    }
  }
};
function validateClusters(value) {
  return validate(value, CLUSTER_SCHEMA);
}

// src/analysis/pipeline.ts
var JSON_ONLY_TAIL = "\n\n\u3010\u6700\u540E\u4E00\u6761\u3011\u76F4\u63A5\u8F93\u51FA JSON \u5BF9\u8C61\u672C\u8EAB\uFF1A\u7B2C\u4E00\u4E2A\u5B57\u7B26\u5FC5\u987B\u662F {\uFF0C\u6700\u540E\u4E00\u4E2A\u5B57\u7B26\u5FC5\u987B\u662F }\u3002\n\u4E0D\u8981\u5199\u201CLet me analyze\u2026\u201D\u3001\u4E0D\u8981\u5206\u6790\u8FC7\u7A0B\u3001\u4E0D\u8981\u89E3\u91CA\u3001\u4E0D\u8981 Markdown\u3002";
async function runAnalysis(opts) {
  const { client, chat, settings, previous, signal, onProgress } = opts;
  const warnings = [];
  let calls = 0;
  const tokens = { prompt: 0, completion: 0 };
  const spend = opts.spend;
  let spentCny = 0;
  const guardSpend = (messages, maxTokens) => {
    if (!spend) return;
    const promptTokens = messages.reduce((n, m) => n + estimateTokens(m.content), 0) + 24;
    const next = costOf(promptTokens, Math.round(maxTokens * 0.55), spend.price);
    const limit = spend.limitCny ?? 0;
    if (limit > 0 && spentCny + next > limit) {
      throw new Error(spendLimitMessage(spentCny, next, limit, calls));
    }
  };
  const accountSpend = (resp, messages, maxTokens) => {
    if (!spend) return;
    const promptTokens = resp.usage?.promptTokens ?? messages.reduce((n, m) => n + estimateTokens(m.content), 0) + 24;
    const completionTokens = resp.usage?.completionTokens ?? Math.round(maxTokens * 0.55);
    spentCny += costOf(promptTokens, completionTokens, spend.price);
  };
  const emit = (e) => onProgress?.(e);
  const ensureNotAborted = () => {
    if (signal?.aborted) throw new Error("\u5DF2\u53D6\u6D88");
  };
  const callModel = async (messages, temperature, maxTokens, label, thinking, jsonMode = false) => {
    ensureNotAborted();
    guardSpend(messages, maxTokens);
    const resp = await chat({ messages, temperature, maxTokens, label, thinking, jsonMode, signal: opts.signal });
    calls += 1;
    if (resp.usage?.promptTokens) tokens.prompt += resp.usage.promptTokens;
    if (resp.usage?.completionTokens) tokens.completion += resp.usage.completionTokens;
    accountSpend(resp, messages, maxTokens);
    return resp;
  };
  const runChatStream = async (messages, temperature, maxTokens, label, thinking) => {
    ensureNotAborted();
    let streamed = 0;
    guardSpend(messages, maxTokens);
    const resp = await chat({
      messages,
      temperature,
      maxTokens,
      label,
      thinking,
      signal: opts.signal,
      onDelta: (text) => {
        streamed += text.length;
        emit({
          stage: "reduce",
          message: `\u5408\u5E76\u4E2D\u2026\u5DF2\u751F\u6210 ${streamed} \u5B57`,
          percent: 90
        });
      }
    });
    calls += 1;
    if (resp.usage?.promptTokens) tokens.prompt += resp.usage.promptTokens;
    if (resp.usage?.completionTokens) tokens.completion += resp.usage.completionTokens;
    accountSpend(resp, messages, maxTokens);
    return resp.text;
  };
  const runChat = async (messages, temperature, maxTokens, label, thinking) => (await callModel(messages, temperature, maxTokens, label, thinking)).text;
  emit({ stage: "fetch-topic", message: "\u8BFB\u53D6\u8BDD\u9898\u4FE1\u606F\u2026", percent: 4 });
  const topic = await client.getTopic(opts.topicId);
  ensureNotAborted();
  emit({ stage: "fetch-comments", message: "\u6293\u53D6\u697C\u5C42\u2026", percent: 10 });
  const fetched = await client.allComments(opts.topicId, {
    ...opts.allCommentsOptions,
    signal,
    onProgress: (loaded, total, page) => emit({
      stage: "fetch-comments",
      message: `\u6293\u53D6\u697C\u5C42 ${loaded}/${total || "?"}\uFF08\u7B2C ${page} \u9875\uFF09`,
      percent: 10 + Math.min(30, loaded / Math.max(1, total) * 30)
    })
  });
  if (fetched.comments.length === 0) {
    throw new Error(
      "\u8C46\u74E3\u6CA1\u6709\u8FD4\u56DE\u4EFB\u4F55\u53EF\u8BFB\u697C\u5C42\uFF08\u53EF\u80FD\u5DF2\u88AB\u5173\u95ED\u3001\u88AB\u6298\u53E0\u6216\u9700\u8981\u767B\u5F55\uFF09\uFF0C\u8FD9\u4E00\u5E16\u65E0\u6CD5\u5206\u6790"
    );
  }
  emit({ stage: "normalize", message: "\u89C4\u8303\u5316\u697C\u5C42\u2026", percent: 42 });
  let comments = normalizeComments(fetched.comments);
  let title = topic.title;
  if (settings.maskNicknames) {
    const masked = maskAuthors(comments, title);
    comments = masked.comments;
    title = masked.title;
  }
  const maskedTopic = { ...topic, title };
  ensureNotAborted();
  const stats = computeStats(maskedTopic, comments, fetched.total);
  emit({ stage: "stats", message: "\u7EDF\u8BA1\u5B8C\u6210\uFF0C\u51C6\u5907\u5206\u6BB5\u2026", percent: 48 });
  const decision = settings.modeDetection ? classifyMode(maskedTopic, stats) : { mode: "mixed", reason: "\u5DF2\u5173\u95ED\u81EA\u52A8\u5224\u522B" };
  const budget = planBudget(opts.contextWindow, settings.budget, settings.maxTopics, {
    outputTokenCap: settings.outputTokenCap,
    segmentSize: settings.segmentSize
  });
  let aliases = previous?.aliases ?? { groups: [] };
  let glossary = "";
  let lexiconHits = [];
  let lexicon = null;
  let candidateTerms = [];
  const digestedPoints = [];
  if (opts.lexiconLoader) {
    emit({ stage: "lexicon", message: "\u67E5\u672C\u7EC4\u4EE3\u53F7\u8BCD\u5178\u2026", percent: 49 });
    lexicon = await opts.lexiconLoader(maskedTopic.groupId, maskedTopic.groupName);
    lexicon ??= emptyLexicon(maskedTopic.groupId, maskedTopic.groupName);
    lexiconHits = scanLexicon(lexicon, comments);
    glossary = renderLexiconGlossary(lexiconHits);
    if (lexiconHits.length > 0) {
      emit({
        stage: "lexicon",
        message: `\u547D\u4E2D ${lexiconHits.length} \u4E2A\u5DF2\u786E\u8BA4\u4EE3\u53F7`,
        percent: 50
      });
    }
    if (settings.resolveAliases) {
      const candidates = collectAliasCandidates(
        comments,
        stats.ipDistribution.map((i) => i.location)
      );
      const novel = novelTerms(candidates, lexicon, 2);
      candidateTerms = novel.map((n) => ({ term: n.term, count: n.count }));
      lexicon = trimPending(
        accumulateEvidence(
          lexicon,
          novel.map((n) => ({
            term: n.term,
            count: n.count,
            topicId: opts.topicId,
            samples: n.samples
          }))
        )
      );
      const promoted = promotedTerms(lexicon);
      if (promoted.length >= 2) {
        emit({ stage: "aliases", message: `\u6709 ${promoted.length} \u4E2A\u8DE8\u5E16\u9AD8\u9891\u4EE3\u53F7\u5F85\u5F52\u5E76\u2026`, percent: 51 });
        try {
          const prompt = buildAliasPrompt(
            promoted.map((p) => ({ term: p.term, count: p.count, samples: p.samples ?? [] })),
            maskedTopic.title
          );
          const raw = await runChat(
            [
              { role: "system", content: prompt.system },
              { role: "user", content: prompt.user }
            ],
            0.1,
            900,
            "\u4EE3\u53F7\u5BF9\u7167",
            "off"
          );
          const evidence = Object.fromEntries(
            promoted.map((p) => [p.term, { count: p.count, topicIds: p.topicIds }])
          );
          const parsed = parseAliasTable(extractJson(raw), new Set(promoted.map((p) => p.term)));
          if (parsed) {
            lexicon = addSuggestedGroups(lexicon, parsed.groups, evidence);
          }
        } catch (err) {
          warnings.push(`\u4EE3\u53F7\u5F52\u5E76\u5931\u8D25\uFF08${err instanceof Error ? err.message : String(err)}\uFF09\uFF0C\u7EE7\u7EED\u5206\u6790`);
        }
      }
    }
    lexicon = prunePending(bumpUsage(lexicon, lexiconHits.map((h) => h.canonical)));
    aliases = mergeAliasTables(aliases, {
      groups: lexiconHits.map((h) => ({ canonical: h.canonical, aliases: h.matched.filter((m) => m !== h.canonical) })).filter((g) => g.aliases.length > 0)
    });
  } else if (settings.resolveAliases && comments.length >= 30) {
    emit({ stage: "aliases", message: "\u8BC6\u522B\u697C\u91CC\u7684\u4EE3\u53F7\u4E0E\u7F29\u5199\u2026", percent: 50 });
    const candidates = collectAliasCandidates(
      comments,
      stats.ipDistribution.map((i) => i.location)
    );
    if (candidates.length >= 5) {
      try {
        const prompt = buildAliasPrompt(candidates, maskedTopic.title);
        const raw = await runChat(
          [
            { role: "system", content: prompt.system },
            { role: "user", content: prompt.user }
          ],
          0.1,
          900,
          "\u4EE3\u53F7\u5BF9\u7167",
          "off"
        );
        const parsed = parseAliasTable(
          extractJson(raw),
          new Set(candidates.map((c) => c.term))
        );
        if (parsed) aliases = mergeAliasTables(aliases, parsed);
        if (!parsed) warnings.push("\u4EE3\u53F7\u5BF9\u7167\u8FD4\u56DE\u7ED3\u679C\u4E0D\u53EF\u7528\uFF0C\u5DF2\u8DF3\u8FC7");
      } catch (err) {
        warnings.push(`\u4EE3\u53F7\u8BC6\u522B\u5931\u8D25\uFF08${err instanceof Error ? err.message : String(err)}\uFF09\uFF0C\u7EE7\u7EED\u5206\u6790`);
      }
    }
    glossary = renderGlossary(aliases);
  }
  const plan = planIncremental(comments, previous?.total ?? 0, previous?.lastCommentId ?? null);
  if (plan.isIncremental) {
    emit({
      stage: "segment",
      message: `\u68C0\u6D4B\u5230\u65B0\u589E ${plan.added} \u5C42\uFF0C\u53EA\u5206\u6790\u65B0\u589E\u90E8\u5206`,
      percent: 52
    });
  }
  const idSet = new Set(comments.map((c) => c.id));
  const target = plan.target;
  const segments = segmentComments(target, budget.segmentBudget);
  if (spend) {
    const perSegmentText = segments.map((seg) => seg.comments.reduce((n, c) => n + estimateTokens(c.text), 0));
    const est = estimatePlan(perSegmentText, segments.length, budget, spend.price);
    emit({ stage: "map", message: describeEstimate(est, spend.limitCny), percent: 52 });
  }
  const COMPACT_HINT = "\n\n\u3010\u8F93\u51FA\u8981\u6C42\u3011\u8FD9\u6B21\u8BF7\u7CBE\u7B80\uFF1Atopics \u6700\u591A 6 \u6761\uFF0C\u6BCF\u6761 description \u2264 40 \u5B57\uFF1BhotComments/highlights \u5404\u6700\u591A 3 \u6761\uFF1B\u603B\u8F93\u51FA\u4E0D\u8D85\u8FC7 1200 \u5B57\u3002\u5FC5\u987B\u662F\u4E00\u4E2A\u5B8C\u6574\u3001\u53EF\u88AB JSON.parse \u89E3\u6790\u7684 JSON \u5BF9\u8C61\uFF0C\u4E0D\u8981 Markdown \u4EE3\u7801\u5757\u3002";
  const unwrapShape = (value, isDigest) => {
    const looksRight = (v) => {
      if (!v || typeof v !== "object" || Array.isArray(v)) return false;
      const o = v;
      return isDigest ? Array.isArray(o["points"]) : Array.isArray(o["topics"]) || typeof o["headline"] === "string";
    };
    if (Array.isArray(value)) {
      const looksLikeTopic = (x) => {
        if (!x || typeof x !== "object" || Array.isArray(x)) return false;
        const o = x;
        return typeof o["entity"] === "string" && typeof o["description"] === "string";
      };
      if (!isDigest && value.length > 0 && value.every(looksLikeTopic)) {
        return { headline: "", topics: value };
      }
      const firstObj = value.find((x) => x && typeof x === "object" && !Array.isArray(x));
      if (firstObj) return firstObj;
      return value;
    }
    if (!value || typeof value !== "object") return value;
    const obj = value;
    for (const key of ["result", "analysis", "data", "output", "response"]) {
      if (looksRight(obj[key])) return obj[key];
    }
    const keys = Object.keys(obj);
    if (keys.length === 1) {
      const only = obj[keys[0]];
      if (looksRight(only)) return only;
    }
    return value;
  };
  const acceptable = (value, isDigest) => {
    if (isDigest) {
      const digest = coerceDigest(value);
      return Boolean(digest && digest.points.length > 0);
    }
    const result2 = coerceResult(value, decision.mode);
    if (result2.topics.length > 0) return true;
    return result2.headline.trim().length >= 4;
  };
  const takeIt = (value, label, isDigest, sink = warnings) => {
    if (value === null) return null;
    const issues = validate(value, isDigest ? MAP_SCHEMA : RESULT_SCHEMA);
    if (issues.length === 0) return value;
    if (acceptable(value, isDigest)) {
      sink.push(`${label} \u6709 ${issues.length} \u5904\u683C\u5F0F\u504F\u5DEE\uFF08\u5DF2\u81EA\u52A8\u5BB9\u9519\u4F7F\u7528\uFF09`);
      return value;
    }
    return null;
  };
  const askJson = async (system, user, label, isDigest, maxTokens, sink = warnings) => {
    const userFinal = user + JSON_ONLY_TAIL;
    const messages = [
      { role: "system", content: system },
      { role: "user", content: userFinal }
    ];
    let resp;
    try {
      resp = await callModel(messages, settings.temperature, maxTokens, label, settings.thinking, true);
    } catch (err) {
      throw new Error(`${label}\uFF1A${err instanceof Error ? err.message : String(err)}`);
    }
    const raw = resp.text;
    const truncated = resp.finishReason === "length";
    let parsed = extractJson(raw);
    if (parsed === null && resp.reasoning) parsed = extractJson(resp.reasoning);
    parsed = unwrapShape(parsed, isDigest);
    if (truncated) {
      const bigger = Math.min(8192, Math.max(maxTokens * 2, maxTokens + 2048));
      const retryThinking = settings.thinking === "high" ? "low" : settings.thinking;
      let retry;
      try {
        retry = await callModel(
          [
            { role: "system", content: system },
            { role: "user", content: userFinal + COMPACT_HINT }
          ],
          Math.min(settings.temperature, 0.2),
          bigger,
          `${label}\xB7\u7CBE\u7B80\u91CD\u8BD5`,
          retryThinking,
          true
        );
      } catch (err) {
        throw new Error(`${label}\xB7\u7CBE\u7B80\u91CD\u8BD5\uFF1A${err instanceof Error ? err.message : String(err)}`);
      }
      let retryParsed = extractJson(retry.text);
      if (retryParsed === null && retry.reasoning) retryParsed = extractJson(retry.reasoning);
      retryParsed = unwrapShape(retryParsed, isDigest);
      const retryAccepted = takeIt(retryParsed, label, isDigest, sink);
      if (retryAccepted !== null) {
        return retryAccepted;
      }
      const salvaged = takeIt(parsed, label, isDigest, sink);
      if (salvaged !== null) {
        sink.push(`${label} \u8F93\u51FA\u88AB\u622A\u65AD\uFF0C\u5DF2\u7528\u62A2\u6551\u51FA\u7684\u90E8\u5206\u5185\u5BB9`);
        return salvaged;
      }
    } else {
      const accepted = takeIt(parsed, label, isDigest, sink);
      if (accepted !== null) return accepted;
    }
    const issuesText = parsed === null ? "\u8F93\u51FA\u4E0D\u662F\u5408\u6CD5 JSON" : describeIssues(validate(parsed, isDigest ? MAP_SCHEMA : RESULT_SCHEMA));
    const repaired = await tryRepair(raw, issuesText, isDigest, runChat, settings, maxTokens);
    const repairedAccepted = takeIt(repaired, label, isDigest, sink);
    if (repairedAccepted !== null) return repairedAccepted;
    sink.push(
      `${label} ${parsed === null ? "\u672A\u8FD4\u56DE\u53EF\u89E3\u6790 JSON" : "\u5185\u5BB9\u4E0D\u53EF\u7528"}\uFF08finish=${resp.finishReason ?? "\u672A\u77E5"}\uFF0C${raw.length} \u5B57\uFF09\uFF1A${raw.replace(/\s+/g, " ").slice(0, 80)}\u2026`
    );
    return null;
  };
  let result;
  if (segments.length === 1) {
    emit({ stage: "reduce", message: "\u4E00\u6B21\u6027\u5206\u6790\u4E2D\u2026", percent: 60 });
    const prompt = buildDirectPrompt({
      topic: maskedTopic,
      stats,
      comments: segments[0]?.comments ?? [],
      mode: decision.mode,
      maxTopics: settings.maxTopics,
      glossary,
      compressNoise: settings.compressNoise
    });
    const parsed = await askJson(prompt.system, prompt.user, "\u5206\u6790", false, budget.maxOutputTokens);
    result = parsed ? coerceResult(parsed, decision.mode) : await degrade(maskedTopic, stats, runChat, budget.maxOutputTokens, warnings);
  } else {
    const digests = [];
    const slots = new Array(segments.length).fill(null);
    const concurrency = Math.max(
      1,
      Math.min(segments.length, Math.floor(settings.mapConcurrency || 1))
    );
    let nextIndex = 0;
    let finished = 0;
    emit({
      stage: "map",
      message: `\u5206 ${segments.length} \u6BB5\u5E76\u53D1\u5206\u6790\uFF08\u540C\u65F6 ${concurrency} \u6BB5\uFF09\u2026`,
      percent: 55
    });
    const mapTokens = Math.min(
      budget.maxOutputTokens,
      Math.max(1200, Math.floor(budget.maxOutputTokens * 0.55))
    );
    const runSegment = async (comments2, label, segmentIndex, sink) => {
      const prompt = buildMapPrompt({
        topic: maskedTopic,
        stats,
        comments: comments2,
        segmentIndex,
        segmentCount: segments.length,
        mode: decision.mode,
        glossary,
        compressNoise: settings.compressNoise
      });
      const parsed = await askJson(prompt.system, prompt.user, label, true, mapTokens, sink);
      return parsed ? coerceDigest(parsed) : null;
    };
    const safeRunSegment = async (comments2, label, segmentIndex, sink) => {
      try {
        return await runSegment(comments2, label, segmentIndex, sink);
      } catch (err) {
        if (signal?.aborted) throw err;
        const msg = err instanceof Error ? err.message : String(err);
        if (msg) sink.push(msg);
        return null;
      }
    };
    const mergeDigests = (parts) => ({
      points: parts.flatMap((p) => p.points).slice(0, 12),
      standouts: parts.flatMap((p) => p.standouts).slice(0, 8),
      openQuestions: [...new Set(parts.flatMap((p) => p.openQuestions))].slice(0, 8)
    });
    const summarizeFailReason = (sinks) => {
      const last = sinks.flat().filter(Boolean).pop();
      if (!last) return "\u6A21\u578B\u8F93\u51FA\u8D85\u957F\u6216\u4E0D\u662F JSON";
      return last.length > 140 ? `${last.slice(0, 140)}\u2026` : last;
    };
    const worker = async () => {
      for (; ; ) {
        const i = nextIndex;
        nextIndex += 1;
        if (i >= segments.length) return;
        const segment = segments[i];
        if (!segment) return;
        ensureNotAborted();
        const n = segment.index + 1;
        const sink = [];
        let digest = await safeRunSegment(segment.comments, `\u6BB5 ${n}`, segment.index, sink);
        if (digest) {
          warnings.push(...sink);
        } else if (segment.comments.length >= 8) {
          const mid = Math.ceil(segment.comments.length / 2);
          const halves = [segment.comments.slice(0, mid), segment.comments.slice(mid)];
          const partSinks = halves.map(() => []);
          const parts = (await Promise.all(
            halves.map(
              (comments2, j) => safeRunSegment(comments2, `\u6BB5 ${n}-${j + 1}`, segment.index, partSinks[j])
            )
          )).filter((x) => x !== null);
          if (parts.length > 0) {
            digest = mergeDigests(parts);
            if (parts.length < halves.length) {
              warnings.push(`\u7B2C ${n} \u6BB5\u62C6\u6210\u4E24\u534A\u91CD\u8BD5\uFF0C\u53EA\u6062\u590D\u4E86 ${parts.length}/2 \u4EFD\u5185\u5BB9`);
            }
          } else {
            warnings.push(`\u7B2C ${n} \u6BB5\u672A\u80FD\u4EA7\u51FA\u7ED3\u6784\u5316\u7ED3\u679C\uFF08${summarizeFailReason([sink, ...partSinks])}\uFF09\uFF0C\u5DF2\u8DF3\u8FC7`);
          }
        } else {
          warnings.push(`\u7B2C ${n} \u6BB5\u672A\u80FD\u4EA7\u51FA\u7ED3\u6784\u5316\u7ED3\u679C\uFF08${summarizeFailReason([sink])}\uFF09\uFF0C\u5DF2\u8DF3\u8FC7`);
        }
        if (digest) slots[i] = digest;
        finished += 1;
        emit({
          stage: "map",
          message: `\u5DF2\u5B8C\u6210 ${finished}/${segments.length} \u6BB5\uFF08\u540C\u65F6 ${concurrency} \u6BB5\uFF09`,
          percent: 55 + Math.round(finished / segments.length * 25)
        });
      }
    };
    await Promise.all(
      Array.from({ length: concurrency }, () => worker())
    );
    for (const slot of slots) {
      if (slot) {
        digests.push(slot);
        digestedPoints.push(...slot.points);
      }
    }
    if (digests.length === 0) {
      emit({ stage: "reduce", message: "\u5206\u6BB5\u5931\u8D25\uFF0C\u5C1D\u8BD5\u6574\u4F53\u5206\u6790\u2026", percent: 82 });
      result = await degrade(maskedTopic, stats, runChat, budget.maxOutputTokens, warnings);
    } else {
      emit({ stage: "reduce", message: "\u5408\u5E76\u5404\u6BB5\u7ED3\u8BBA\u2026", percent: 84 });
      const prompt = buildReducePrompt({
        topic: maskedTopic,
        stats,
        digests,
        mode: decision.mode,
        maxTopics: settings.maxTopics,
        glossary,
        previous: previous ? {
          aiSummary: previous.result.headline,
          topicNames: previous.result.topics.map((t) => t.entity),
          total: previous.total
        } : null
      });
      let mergedText;
      try {
        mergedText = await runChatStream(
          [
            { role: "system", content: prompt.system },
            { role: "user", content: prompt.user + JSON_ONLY_TAIL }
          ],
          settings.temperature,
          budget.maxOutputTokens,
          "\u5408\u5E76"
        );
      } catch (err) {
        warnings.push(
          `\u5408\u5E76\u9636\u6BB5\u6D41\u5F0F\u5931\u8D25\uFF08${err instanceof Error ? err.message : String(err)}\uFF09\uFF0C\u6539\u7528\u666E\u901A\u8BF7\u6C42\u91CD\u8BD5`
        );
        mergedText = await runChat(
          [
            { role: "system", content: prompt.system },
            { role: "user", content: prompt.user + JSON_ONLY_TAIL }
          ],
          settings.temperature,
          budget.maxOutputTokens,
          "\u5408\u5E76"
        );
      }
      const parsed = extractJson(mergedText);
      result = parsed ? coerceResult(parsed, decision.mode) : await degrade(maskedTopic, stats, runChat, budget.maxOutputTokens, warnings);
    }
  }
  emit({ stage: "verify", message: "\u6821\u9A8C\u5F15\u7528\u2026", percent: 94 });
  result = sanitizeResult(result, comments, idSet, decision.mode, settings.maxTopics, warnings);
  if (settings.stanceClustering !== false && decision.mode !== "chat" && (result.stances?.length ?? 0) >= 2) {
    const clusters = await clusterStances(
      result.stances ?? [],
      maskedTopic.title,
      runChat,
      comments,
      idSet,
      warnings,
      digestedPoints
    );
    if (clusters && clusters.length > 0) result = { ...result, opinionClusters: clusters };
  }
  if (plan.isIncremental && previous?.result) {
    const merged = mergeIncrementalResult(
      previous.result,
      result,
      { added: plan.added, previousTotal: previous.total ?? 0, maxTopics: settings.maxTopics }
    );
    result = { ...result, ...merged };
  }
  const topLiked = [...comments].filter((c) => c.likes > 0).sort((a, b) => b.likes - a.likes).slice(0, 5).map((c) => ({ floor: c.floor, authorName: c.authorName, text: c.text, likes: c.likes }));
  return {
    result,
    topLiked,
    citations: collectCitations(result, comments),
    aliases,
    lexiconHits,
    lexicon,
    candidateTerms,
    stats,
    topic: maskedTopic,
    comments,
    idSet,
    calls,
    tokens,
    ...spend ? { costCny: spentCny } : {},
    mode: decision,
    incremental: { isIncremental: plan.isIncremental, added: plan.added, note: plan.note },
    total: comments.length,
    lastCommentId: comments[comments.length - 1]?.id ?? "",
    warnings
  };
}
function collectCitations(result, comments) {
  const byId = new Map(comments.map((c) => [c.id, c]));
  const ids = /* @__PURE__ */ new Set();
  for (const t of result.topics) for (const id of t.citations) ids.add(id);
  for (const h of result.hotComments) ids.add(h.commentId);
  for (const h of result.highlights) ids.add(h.commentId);
  for (const s of result.stances ?? []) for (const p of s.points) for (const id of p.citations) ids.add(id);
  for (const c of result.opinionClusters ?? []) for (const id of c.citations) ids.add(id);
  const out = [];
  for (const id of ids) {
    const c = byId.get(id);
    if (!c) continue;
    out.push({ id, floor: c.floor, authorName: c.authorName, text: c.text });
  }
  out.sort((a, b) => a.floor - b.floor);
  return out;
}
async function clusterStances(stances, title, runChat, comments, idSet, warnings, rawPoints) {
  try {
    const prompt = buildStanceClusterPrompt(stances, title, rawPoints);
    const raw = await runChat(
      [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user }
      ],
      0.1,
      700,
      "\u7ACB\u573A\u805A\u7C7B"
    );
    const parsed = extractJson(raw);
    if (parsed === null) {
      warnings.push("\u89C2\u70B9\u805A\u7C7B\u8FD4\u56DE\u4E0D\u53EF\u89E3\u6790\uFF0C\u5DF2\u8DF3\u8FC7\uFF08\u7ACB\u573A\u5206\u5E03\u4ECD\u7136\u53EF\u7528\uFF09");
      return null;
    }
    if (validateClusters(parsed).length > 0) {
      warnings.push("\u89C2\u70B9\u805A\u7C7B\u8FD4\u56DE\u683C\u5F0F\u4E0D\u5BF9\uFF0C\u5DF2\u8DF3\u8FC7\uFF08\u7ACB\u573A\u5206\u5E03\u4ECD\u7136\u53EF\u7528\uFF09");
      return null;
    }
    const resolveRef = makeRefResolver(comments, idSet);
    const rawClusters = parsed.clusters ?? [];
    const clusters = [];
    let dropped = 0;
    for (const item of rawClusters) {
      const c = item;
      const label = typeof c["label"] === "string" ? c["label"].trim() : "";
      const summary = typeof c["summary"] === "string" ? c["summary"].trim() : "";
      if (!label || !summary) {
        dropped += 1;
        continue;
      }
      const sideRaw = String(c["side"] ?? "mixed");
      const side = ["pro", "con", "mixed"].includes(sideRaw) ? sideRaw : "mixed";
      const citations = [
        ...new Set(
          (Array.isArray(c["citations"]) ? c["citations"] : []).map((r) => resolveRef(String(r))).filter((x) => Boolean(x))
        )
      ];
      if (citations.length === 0) {
        dropped += 1;
        continue;
      }
      clusters.push({ label, side, summary, citations });
    }
    if (dropped > 0) warnings.push(`${dropped} \u4E2A\u89C2\u70B9\u7C07\u6CA1\u6709\u53EF\u9A8C\u8BC1\u697C\u5C42\uFF0C\u5DF2\u4E22\u5F03`);
    return clusters;
  } catch (err) {
    warnings.push(
      `\u89C2\u70B9\u805A\u7C7B\u5931\u8D25\uFF08${err instanceof Error ? err.message : String(err)}\uFF09\uFF0C\u5DF2\u8DF3\u8FC7\uFF08\u7ACB\u573A\u5206\u5E03\u4ECD\u7136\u53EF\u7528\uFF09`
    );
    return null;
  }
}
async function tryRepair(raw, errors, isDigest, runChat, settings, maxTokens) {
  try {
    const prompt = buildRepairPrompt(raw, errors, isDigest);
    const repaired = await runChat(
      [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user + JSON_ONLY_TAIL }
      ],
      Math.min(settings.temperature, 0.2),
      maxTokens,
      "\u4FEE\u590D JSON"
    );
    const parsed = extractJson(repaired);
    if (parsed === null) return null;
    const issues = validate(parsed, isDigest ? MAP_SCHEMA : RESULT_SCHEMA);
    return issues.length === 0 ? parsed : null;
  } catch {
    return null;
  }
}
async function degrade(topic, stats, runChat, maxTokens, warnings) {
  try {
    const prompt = buildFallbackPrompt(topic, stats);
    const text = await runChat(
      [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user }
      ],
      0.4,
      Math.min(maxTokens, 800),
      "\u515C\u5E95\u6458\u8981"
    );
    const fb = fallbackResult(text);
    if (fb.headline.trim().length < 4 || fb.headline === "\u5206\u6790\u672A\u5B8C\u6210") {
      throw new Error("\u6A21\u578B\u8FD4\u56DE\u4E86\u7A7A\u6458\u8981\uFF08\u7ED3\u6784\u5316\u8F93\u51FA\u548C\u7EAF\u6587\u672C\u90FD\u4E0D\u53EF\u7528\uFF09");
    }
    warnings.push("\u7ED3\u6784\u5316\u8F93\u51FA\u5931\u8D25\uFF0C\u5DF2\u964D\u7EA7\u4E3A\u7EAF\u6587\u672C\u6458\u8981");
    return fb;
  } catch (err) {
    warnings.push("\u515C\u5E95\u6458\u8981\u4E5F\u5931\u8D25");
    throw new Error(
      `\u6A21\u578B\u8C03\u7528\u5931\u8D25\uFF08\u515C\u5E95\u6458\u8981\u4E5F\u6CA1\u6210\u529F\uFF09\uFF1A${err instanceof Error ? err.message : String(err)}`
    );
  }
}
function coerceDigest(value) {
  const obj = value;
  if (!obj) return null;
  const points = Array.isArray(obj["points"]) ? obj["points"] : [];
  const normalized = points.map((p) => {
    const o = p;
    const claim = typeof o["claim"] === "string" ? o["claim"] : "";
    if (!claim) return null;
    const sentimentRaw = String(o["sentiment"] ?? "neutral");
    const sentiment = ["pos", "neg", "neutral", "mixed"].includes(
      sentimentRaw
    ) ? sentimentRaw : "neutral";
    const evidences = (Array.isArray(o["evidences"]) ? o["evidences"] : []).map((v) => String(v).replace(/[^0-9]/g, "")).filter(Boolean).slice(0, 12);
    return {
      claim,
      quotes: Array.isArray(o["quotes"]) ? o["quotes"].map(String) : [],
      speakers: Array.isArray(o["speakers"]) ? o["speakers"].map(String) : [],
      sentiment,
      evidences
    };
  }).filter((x) => x !== null);
  const standouts = (Array.isArray(obj["standouts"]) ? obj["standouts"] : []).map((s) => {
    const o = s;
    const commentId = typeof o["commentId"] === "string" ? o["commentId"] : "";
    if (!commentId) return null;
    return { commentId, reason: typeof o["reason"] === "string" ? o["reason"] : "" };
  }).filter((x) => x !== null);
  const openQuestions = (Array.isArray(obj["openQuestions"]) ? obj["openQuestions"] : []).map(String);
  if (normalized.length === 0) return null;
  return { points: normalized, standouts, openQuestions };
}
function coerceResult(value, decidedMode) {
  const obj = value ?? {};
  const topics = (Array.isArray(obj["topics"]) ? obj["topics"] : []).map((t) => {
    const o = t;
    const entity = typeof o["entity"] === "string" ? o["entity"] : "";
    const description = typeof o["description"] === "string" ? o["description"] : "";
    if (!entity || !description) return null;
    const sentimentRaw = String(o["sentiment"] ?? "neutral");
    const sentiment = ["pos", "neg", "neutral", "mixed"].includes(
      sentimentRaw
    ) ? sentimentRaw : "neutral";
    return {
      entity,
      description,
      hotness: typeof o["hotness"] === "string" ? o["hotness"] : "\u{1F525}",
      sentiment,
      citations: Array.isArray(o["citations"]) ? o["citations"].map(String) : []
    };
  }).filter((x) => x !== null);
  return {
    mode: decidedMode,
    headline: typeof obj["headline"] === "string" ? obj["headline"] : "",
    topics,
    hotComments: (Array.isArray(obj["hotComments"]) ? obj["hotComments"] : []).map((h) => {
      const o = h;
      const commentId = typeof o["commentId"] === "string" ? o["commentId"] : "";
      if (!commentId) return null;
      return { commentId, floor: 0, why: typeof o["why"] === "string" ? o["why"] : "" };
    }).filter((x) => x !== null),
    highlights: (Array.isArray(obj["highlights"]) ? obj["highlights"] : []).map((h) => {
      const o = h;
      const quote = typeof o["quote"] === "string" ? o["quote"] : "";
      const commentId = typeof o["commentId"] === "string" ? o["commentId"] : "";
      if (!quote || !commentId) return null;
      return { label: typeof o["label"] === "string" ? o["label"] : "\u91D1\u53E5", quote, commentId };
    }).filter((x) => x !== null),
    caveats: (Array.isArray(obj["caveats"]) ? obj["caveats"] : []).map(String),
    stances: (Array.isArray(obj["stances"]) ? obj["stances"] : []).map((s) => {
      const o = s;
      const label = typeof o["label"] === "string" ? o["label"].trim() : "";
      if (!label) return null;
      const sideRaw = String(o["side"] ?? "mixed");
      const side = ["pro", "con", "mixed"].includes(sideRaw) ? sideRaw : "mixed";
      const points = (Array.isArray(o["points"]) ? o["points"] : []).map((p) => {
        const po = p;
        const claim = typeof po["claim"] === "string" ? po["claim"].trim() : "";
        if (!claim) return null;
        return {
          claim,
          citations: Array.isArray(po["citations"]) ? po["citations"].map(String) : []
        };
      }).filter((x) => x !== null);
      const shareRaw = Number(o["share"]);
      return {
        label,
        side,
        ...Number.isFinite(shareRaw) ? { share: shareRaw } : {},
        points
      };
    }).filter((x) => x !== null)
  };
}
function makeRefResolver(comments, idSet) {
  const floorToId = new Map(comments.map((c) => [String(c.floor), c.id]));
  return (raw) => {
    const text = String(raw ?? "").trim();
    if (!text) return null;
    if (idSet.has(text)) return text;
    const parts = text.match(/\d+/g) ?? [];
    for (const digits of parts) {
      if (idSet.has(digits)) return digits;
      const byFloor = floorToId.get(digits);
      if (byFloor) return byFloor;
    }
    return null;
  };
}
function sanitizeResult(result, comments, idSet, mode, maxTopics, warnings) {
  const byId = new Map(comments.map((c) => [c.id, c]));
  const resolveRef = makeRefResolver(comments, idSet);
  let uncited = 0;
  const topics = result.topics.slice(0, maxTopics).map((t) => {
    const citations = [
      ...new Set(
        t.citations.map((id) => resolveRef(id)).filter((x) => Boolean(x))
      )
    ];
    if (citations.length === 0) uncited += 1;
    return { ...t, citations };
  });
  if (uncited > 0) warnings.push(`${uncited} \u4E2A\u8BDD\u9898\u672A\u6807\u6CE8\u53EF\u8DF3\u8F6C\u697C\u5C42\uFF08\u5185\u5BB9\u4FDD\u7559\uFF09`);
  const hotComments = result.hotComments.map((h) => {
    const id = resolveRef(h.commentId);
    const c = id ? byId.get(id) : void 0;
    if (!id || !c) return null;
    return { ...h, commentId: id, floor: c.floor };
  }).filter((x) => x !== null);
  const droppedHot = result.hotComments.length - hotComments.length;
  if (droppedHot > 0) warnings.push(`${droppedHot} \u6761\u70ED\u8BC4\u6307\u5411\u4E86\u4E0D\u5B58\u5728\u7684\u697C\u5C42\uFF0C\u5DF2\u4E22\u5F03`);
  const highlights = result.highlights.map((h) => {
    const id = resolveRef(h.commentId);
    const c = id ? byId.get(id) : void 0;
    if (!id || !c) return null;
    const quote = matchQuoteInText(h.quote, c.text);
    if (!quote) return null;
    return { ...h, quote, commentId: id };
  }).filter((x) => x !== null);
  const droppedHighlights = result.highlights.length - highlights.length;
  if (droppedHighlights > 0) warnings.push(`${droppedHighlights} \u5904"\u540D\u573A\u9762"\u5F15\u6587\u4E0E\u539F\u6587\u4E0D\u7B26\uFF0C\u5DF2\u4E22\u5F03`);
  const rawStances = result.stances ?? [];
  const stances = rawStances.slice(0, 6).map((s) => ({
    ...s,
    points: s.points.slice(0, 8).map((p) => ({
      claim: p.claim,
      citations: [
        ...new Set(
          p.citations.map((r) => resolveRef(r)).filter((x) => Boolean(x))
        )
      ]
    })).filter((p) => p.citations.length > 0)
  })).filter((s) => s.points.length > 0);
  const droppedStances = rawStances.length - stances.length;
  if (droppedStances > 0) {
    warnings.push(`${droppedStances} \u6761\u7ACB\u573A\u6CA1\u6709\u53EF\u9A8C\u8BC1\u7684\u8BBA\u70B9\u697C\u5C42\uFF0C\u5DF2\u4E22\u5F03`);
  }
  const weights = stances.map((s) => s.points.reduce((n, p) => n + p.citations.length, 0));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const withShare = stances.map((s, i) => {
    const share = Number.isFinite(s.share) ? Math.round(Math.min(100, Math.max(0, s.share))) : totalWeight > 0 ? Math.round((weights[i] ?? 0) / totalWeight * 100) : void 0;
    return share === void 0 ? s : { ...s, share };
  });
  return { ...result, mode, topics, hotComments, highlights, stances: withShare };
}

// src/data/legacy-html.ts
var ENTITIES = [
  [/&nbsp;/g, " "],
  [/&lt;/g, "<"],
  [/&gt;/g, ">"],
  [/&quot;/g, '"'],
  [/&#39;/g, "'"],
  [/&amp;/g, "&"]
];
function decodeEntities(s) {
  let out = s;
  for (const [re, ch] of ENTITIES) out = out.replace(re, ch);
  return out;
}
function stripTags(s) {
  return decodeEntities(s.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ")).replace(/[ \t]+/g, " ").trim();
}
function parseLegacyHtml(html) {
  const out = [];
  const lower = html.toLowerCase();
  let cursor = 0;
  while (cursor < lower.length) {
    const liStart = lower.indexOf("<li", cursor);
    if (liStart < 0) break;
    const tagEnd = lower.indexOf(">", liStart);
    if (tagEnd < 0) break;
    const tag = lower.slice(liStart, tagEnd);
    if (!tag.includes("comment")) {
      cursor = tagEnd + 1;
      continue;
    }
    const closeIdx = lower.indexOf("</li>", tagEnd);
    if (closeIdx < 0) break;
    const inner = html.slice(tagEnd + 1, closeIdx);
    cursor = closeIdx + 5;
    const text = stripTags(inner);
    if (!text) continue;
    let authorName = "\u533F\u540D";
    const author = inner.match(/<a[^>]*href=["'][^"']*\/people\/[^"']*["'][^>]*>([^<]{1,40})<\/a>/i) ?? inner.match(/<h4[^>]*>\s*<a[^>]*>([^<]{1,40})<\/a>/i);
    if (author?.[1]) authorName = decodeEntities(author[1]).trim();
    let likes = 0;
    const likeMatch = inner.match(/赞\s*[（(]\s*(\d{1,5})\s*[)）]/) ?? inner.match(/(\d{1,5})\s*人?\s*赞/);
    if (likeMatch?.[1]) likes = Number(likeMatch[1]);
    const timeMatch = text.match(/(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}(?::\d{2})?|\d{2}-\d{2}\s+\d{2}:\d{2})/);
    const createdAt = timeMatch?.[1] ?? "";
    out.push({ authorName, text, likes, createdAt });
  }
  return out;
}
function legacyToRaw(list, offset = 0) {
  return list.map((c, i) => ({
    id: `html-${offset + i + 1}`,
    text: c.text,
    create_time: c.createdAt,
    ip_location: "",
    vote_count: c.likes,
    is_folded: false,
    is_deleted: false,
    photos: [],
    author: { id: `html-a-${c.authorName}`, name: c.authorName }
  }));
}

// src/data/douban-client.ts
var DOUBAN_API_BASE = "https://m.douban.com/rexxar/api/v2/group/topic";
var PAGE_SIZE = 100;
var MAX_PAGES = 200;
var DoubanError = class extends Error {
  code;
  status;
  constructor(code, message, status) {
    super(message);
    this.name = "DoubanError";
    this.code = code;
    this.status = status;
  }
};
var defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms));
var DoubanClient = class {
  fetchImpl;
  timeoutMs;
  pageSize;
  delayMs;
  sleep;
  maxRetries;
  constructor(opts) {
    this.fetchImpl = opts.fetchImpl;
    this.timeoutMs = opts.timeoutMs && opts.timeoutMs > 0 ? opts.timeoutMs : 2e4;
    this.pageSize = opts.pageSize ?? PAGE_SIZE;
    this.delayMs = opts.delayMs ?? 300;
    this.sleep = opts.sleep ?? defaultSleep;
    this.maxRetries = opts.maxRetries ?? 3;
  }
  async getTopic(topicId) {
    const json = await this.requestJson(`${DOUBAN_API_BASE}/${encodeURIComponent(topicId)}`);
    const obj = json;
    if (obj["id"] === void 0) throw new DoubanError("parse", "\u8BDD\u9898\u6570\u636E\u7F3A\u5C11 id");
    const group = obj["group"] ?? {};
    return {
      id: String(obj["id"]),
      title: String(obj["title"] ?? ""),
      content: htmlToText(String(obj["content"] ?? "")),
      groupId: String(group["id"] ?? ""),
      groupName: String(group["name"] ?? ""),
      abstract: String(obj["abstract"] ?? ""),
      createTime: String(obj["create_time"] ?? ""),
      updateTime: String(obj["update_time"] ?? ""),
      commentsCount: Number(obj["comments_count"] ?? 0),
      readCount: Number(obj["read_count"] ?? 0),
      likeCount: Number(obj["like_count"] ?? 0),
      isPrivate: Boolean(obj["is_private"]),
      isEvent: Boolean(obj["is_event"]),
      ipLocation: String(obj["ip_location"] ?? "")
    };
  }
  async listComments(topicId, start, count = PAGE_SIZE) {
    const url = `${DOUBAN_API_BASE}/${encodeURIComponent(topicId)}/comments?start=${start}&count=${count}`;
    const json = await this.requestJson(url);
    const list = Array.isArray(json["comments"]) ? json["comments"] : [];
    return { comments: list, total: Number(json["total"] ?? 0) };
  }
  /**
   * 小组主题列表。批量分析的"选帖"界面靠它拿准确回复数；
   * 接口不可用时调用方退回 DOM 抓取（页面上的 a[href*="/topic/"]）。
   */
  async listGroupTopics(groupId, opts = {}) {
    const start = opts.start ?? 0;
    const count = opts.count ?? 50;
    const url = `https://m.douban.com/rexxar/api/v2/group/${encodeURIComponent(groupId)}/topics?start=${start}&count=${count}`;
    const json = await this.requestJson(url);
    const list = Array.isArray(json["topics"]) ? json["topics"] : Array.isArray(json["items"]) ? json["items"] : [];
    const topics = [];
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const id = String(item["id"] ?? item["topic_id"] ?? "");
      if (!id) continue;
      const rawTitle = item["title"] ?? item["name"] ?? "";
      topics.push({
        topicId: id,
        title: htmlToText(String(rawTitle)).trim() || `\u8BDD\u9898 ${id}`,
        url: String(item["url"] ?? `https://www.douban.com/group/topic/${id}/`),
        replies: Number(item["comments_count"] ?? item["comment_count"] ?? item["replies"] ?? 0),
        lastReply: String(item["update_time"] ?? item["last_comment_time"] ?? ""),
        createTime: String(item["create_time"] ?? "")
      });
    }
    return { topics, total: Number(json["total"] ?? topics.length) };
  }
  async allComments(topicId, opts = {}) {
    const { signal, onProgress, skipBefore = 0 } = opts;
    const collected = [];
    let total = 0;
    let pages = 0;
    let start = Math.max(0, skipBefore);
    while (pages < MAX_PAGES) {
      if (signal?.aborted) throw new DoubanError("aborted", "\u5DF2\u53D6\u6D88");
      let page;
      try {
        page = await this.listComments(topicId, start, this.pageSize);
      } catch (err) {
        if (err instanceof DoubanError && err.code === "parse" && collected.length === 0) {
          const legacy = await this.tryLegacyParse(topicId, signal);
          if (legacy.length > 0) return { comments: legacy, total: legacy.length, pages: 1 };
        }
        throw err;
      }
      total = page.total;
      pages += 1;
      collected.push(...page.comments);
      onProgress?.(start + page.comments.length, total, pages);
      if (page.comments.length === 0) break;
      start += page.comments.length;
      if (start >= total) break;
      await this.sleep(this.delayMs + Math.round(Math.random() * 150));
    }
    return { comments: collected, total, pages };
  }
  /** 极端降级：抓页面 HTML 用旧解析器，合成 id。失败返回空数组，不覆盖原始错误 */
  async tryLegacyParse(topicId, signal) {
    const all = [];
    try {
      for (let start = 0; start < MAX_PAGES * this.pageSize; start += this.pageSize) {
        if (signal?.aborted) break;
        const url = `https://www.douban.com/group/topic/${encodeURIComponent(topicId)}/?start=${start}`;
        const resp = await this.fetchImpl(url, { credentials: "include" });
        if (!resp.ok) break;
        const parsed = legacyToRaw(parseLegacyHtml(await resp.text()), all.length);
        if (parsed.length === 0) break;
        all.push(...parsed);
        await this.sleep(this.delayMs);
      }
    } catch {
      return all;
    }
    return all;
  }
  // ── 内部 ──
  /** 带超时的 fetch：20 秒没有任何响应就放弃，让重试/下一步接手 */
  async timedFetch(url) {
    const timeoutMs = this.timeoutMs;
    let timer;
    try {
      return await Promise.race([
        Promise.resolve().then(
          () => this.fetchImpl(url, {
            credentials: "include",
            signal: AbortSignal.timeout(timeoutMs)
          })
        ),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            const err = new Error(`\u8C46\u74E3\u63A5\u53E3\u8D85\u65F6\uFF08${Math.round(timeoutMs / 1e3)} \u79D2\u65E0\u54CD\u5E94\uFF09`);
            err.name = "TimeoutError";
            reject(err);
          }, timeoutMs);
        })
      ]);
    } catch (err) {
      if (err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError")) {
        throw new DoubanError(
          "network",
          `\u8C46\u74E3\u63A5\u53E3\u8D85\u65F6\uFF08${Math.round(this.timeoutMs / 1e3)} \u79D2\u65E0\u54CD\u5E94\uFF09\uFF0C\u4F1A\u81EA\u52A8\u91CD\u8BD5`
        );
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  /** 读响应体也纳入超时：大页面读一半超时同样会抛原生 "signal timed out" */
  async timedText(resp) {
    const timeoutMs = this.timeoutMs;
    let timer;
    try {
      return await Promise.race([
        resp.text(),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            const err = new Error(`\u8C46\u74E3\u54CD\u5E94\u8BFB\u53D6\u8D85\u65F6\uFF08${Math.round(timeoutMs / 1e3)} \u79D2\uFF09`);
            err.name = "TimeoutError";
            reject(err);
          }, timeoutMs);
        })
      ]);
    } catch (err) {
      if (err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError")) {
        throw new DoubanError(
          "network",
          `\u8C46\u74E3\u63A5\u53E3\u8D85\u65F6\uFF08${Math.round(timeoutMs / 1e3)} \u79D2\u65E0\u54CD\u5E94\uFF09\uFF0C\u4F1A\u81EA\u52A8\u91CD\u8BD5`
        );
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  async requestJson(url) {
    let lastError = null;
    for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
      try {
        return await this.requestOnce(url);
      } catch (err) {
        const e = err instanceof DoubanError ? err : new DoubanError("network", String(err));
        lastError = e;
        const retriable = e.code === "rate-limited" || e.code === "network";
        if (!retriable || attempt === this.maxRetries) throw e;
        await this.sleep(1e3 * 2 ** attempt);
      }
    }
    throw lastError ?? new DoubanError("network", "\u8BF7\u6C42\u5931\u8D25");
  }
  async requestOnce(url) {
    let resp;
    try {
      resp = await this.timedFetch(url);
    } catch (err) {
      if (err instanceof DoubanError) throw err;
      throw new DoubanError("network", `\u7F51\u7EDC\u9519\u8BEF\uFF1A${String(err)}`);
    }
    if (resp.status === 403) {
      const text2 = await this.timedText(resp);
      if (text2.includes("need_permission")) {
        throw new DoubanError(
          "forbidden",
          "\u8C46\u74E3\u8981\u6C42\u767B\u5F55\u540E\u624D\u80FD\u8BFB\u53D6\u8FD9\u4E2A\u697C\uFF08need_permission\uFF09\u3002\u8BF7\u786E\u8BA4\u6D4F\u89C8\u5668\u91CC\u5DF2\u767B\u5F55\u8C46\u74E3\uFF1B\u5982\u679C\u521A\u6279\u91CF\u6293\u8FC7\uFF0C\u53EF\u80FD\u662F\u4E34\u65F6\u9650\u6D41\uFF0C\u7B49\u51E0\u5206\u949F\u518D\u8BD5\u3002",
          403
        );
      }
      throw new DoubanError("forbidden", "\u65E0\u6743\u8BBF\u95EE\uFF08\u53EF\u80FD\u662F\u79C1\u5BC6\u5C0F\u7EC4\uFF0C\u9700\u8981\u5148\u52A0\u5165\u6216\u767B\u5F55\uFF09", 403);
    }
    if (resp.status === 404) throw new DoubanError("not-found", "\u8BDD\u9898\u4E0D\u5B58\u5728\u6216\u5DF2\u5220\u9664", 404);
    if (resp.status === 429) throw new DoubanError("rate-limited", "\u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41", 429);
    if (resp.status >= 500) {
      throw new DoubanError("network", `\u8C46\u74E3\u670D\u52A1\u5F02\u5E38\uFF08HTTP ${resp.status}\uFF09`, resp.status);
    }
    if (!resp.ok) throw new DoubanError("parse", `HTTP ${resp.status}`, resp.status);
    const text = await this.timedText(resp);
    try {
      return JSON.parse(text);
    } catch {
      throw new DoubanError("parse", "\u8FD4\u56DE\u5185\u5BB9\u4E0D\u662F JSON\uFF08\u53EF\u80FD\u88AB\u767B\u5F55\u9875\u6216\u9A8C\u8BC1\u7801\u62E6\u622A\uFF09");
    }
  }
};

// src/background/runner.ts
var ConfigError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "ConfigError";
  }
};
function resolvePreset(config) {
  if (config.providerId === CUSTOM_PROVIDER.id) {
    if (!config.baseUrl) throw new ConfigError("\u81EA\u5B9A\u4E49\u4F9B\u5E94\u5546\u8FD8\u6CA1\u586B base URL");
    return {
      ...CUSTOM_PROVIDER,
      baseUrl: config.baseUrl,
      contextWindow: config.analysis.contextWindowOverride ?? CUSTOM_PROVIDER.contextWindow
    };
  }
  const preset2 = findProvider(config.providerId);
  if (!preset2) throw new ConfigError(`\u672A\u77E5\u4F9B\u5E94\u5546\uFF1A${config.providerId}`);
  return {
    ...preset2,
    baseUrl: config.baseUrl || preset2.baseUrl,
    contextWindow: config.analysis.contextWindowOverride ?? preset2.contextWindow
  };
}
function resolveApiKey(config) {
  const keyId = endpointKey(config.providerId, config.baseUrl);
  const key = config.keys[keyId] ?? (config.providerId === "custom" ? config.keys["custom"] ?? "" : "");
  if (!key) throw new ConfigError("\u8FD8\u6CA1\u586B API Key\uFF08\u53F3\u952E\u6269\u5C55\u56FE\u6807 \u2192 \u8BBE\u7F6E\uFF09");
  return key;
}
function resolveProviderLabel(config, preset2) {
  const hit = findTarget(config, config.providerId, config.baseUrl);
  if (hit?.label) return hit.label;
  if (config.providerId === "custom") {
    try {
      return new URL(config.baseUrl).host;
    } catch {
      return "\u81EA\u5B9A\u4E49";
    }
  }
  return preset2.name;
}
function assertModel(config) {
  const model = config.model.trim();
  if (!model) throw new ConfigError("\u8FD8\u6CA1\u9009\u6A21\u578B\uFF08\u8BBE\u7F6E\u91CC\u70B9\u300C\u83B7\u53D6\u6A21\u578B\u5217\u8868\u300D\u6216\u624B\u52A8\u586B\u5199\uFF09");
  return model;
}
function originPattern(baseUrl) {
  const url = new URL(baseUrl);
  return `${url.protocol}//${url.host}/*`;
}
async function hasOriginPermission(baseUrl) {
  try {
    return await chrome.permissions.contains({ origins: [originPattern(baseUrl)] });
  } catch {
    return false;
  }
}
function hasLexiconContent(lexicon) {
  return lexicon.entries.length > 0 || Object.keys(lexicon.pending).length > 0;
}
function makeChatFn(preset2, apiKey, model, fetchImpl, beforeCall, llmTimeoutMs) {
  return async ({ messages, temperature, maxTokens, thinking, label, signal, jsonMode, onDelta }) => {
    await beforeCall?.(label || "\u6A21\u578B\u8C03\u7528");
    const request = {
      preset: preset2,
      apiKey,
      model,
      messages,
      temperature,
      maxTokens,
      thinking,
      jsonMode,
      signal
    };
    if (onDelta) {
      let text = "";
      try {
        for await (const delta of streamChat(request, fetchImpl, {
          timeoutMs: llmTimeoutMs
        })) {
          text += delta;
          onDelta(delta);
        }
        if (text.trim()) return { text, latencyMs: 0 };
        return sendChat({ ...request, stream: false }, fetchImpl, {
          timeoutMs: llmTimeoutMs
        });
      } catch (err) {
        if (text.length > 0) throw err;
        return sendChat({ ...request, stream: false }, fetchImpl, {
          timeoutMs: llmTimeoutMs
        });
      }
    }
    return sendChat(request, fetchImpl, { timeoutMs: llmTimeoutMs });
  };
}
async function analyzeOne(opts) {
  const { config, history: history2, lexiconStore: lexiconStore2, onProgress, signal, fetchImpl, doubanFetch, beforeCall, llmTimeoutMs } = opts.deps;
  const preset2 = resolvePreset(config);
  const apiKey = resolveApiKey(config);
  const model = assertModel(config);
  if (!await hasOriginPermission(preset2.baseUrl)) {
    throw new ConfigError(
      `\u8FD8\u6CA1\u6709\u6388\u6743\u8BBF\u95EE ${originPattern(preset2.baseUrl)}\uFF0C\u8BF7\u5230\u8BBE\u7F6E\u9875\u70B9\u300C\u4FDD\u5B58\u5E76\u6388\u6743\u300D`
    );
  }
  const previous = await history2.get(opts.topicId);
  const doubanFetchImpl = doubanFetch ?? fetchImpl ?? ((url, init) => fetch(url, init));
  const llmFetchImpl = fetchImpl ?? ((url, init) => fetch(url, init));
  const client = new DoubanClient({ fetchImpl: doubanFetchImpl });
  const settings = config.analysis;
  const price = resolvePrice(
    preset2.id,
    { input: settings.priceInputPerM ?? null, output: settings.priceOutputPerM ?? null },
    preset2.baseUrl
  );
  const limitCny = Number(settings.maxSpendCny) > 0 ? Number(settings.maxSpendCny) : 0;
  const output = await runAnalysis({
    topicId: opts.topicId,
    url: opts.url,
    client,
    chat: makeChatFn(preset2, apiKey, model, llmFetchImpl, beforeCall, llmTimeoutMs),
    settings,
    contextWindow: preset2.contextWindow,
    previous,
    signal,
    onProgress,
    ...price ? { spend: { price, limitCny } } : {},
    lexiconLoader: async (groupId, groupName) => {
      if (!groupId) return null;
      const current = await lexiconStore2.get(groupId) ?? emptyLexicon(groupId, groupName || "");
      const preset3 = seedPresetForGroup(config, groupId, groupName || current.groupName);
      if (preset3 && !current.seededAt) {
        const seeded = applySeed(current, preset3.entries);
        const next = {
          ...seeded.lexicon,
          groupName: groupName || current.groupName,
          seededAt: Date.now(),
          seededPreset: preset3.id
        };
        await lexiconStore2.save(next);
        return next;
      }
      return current;
    },
    onLexiconUpdate: async (lexicon) => {
      if (hasLexiconContent(lexicon)) await lexiconStore2.save(lexicon);
    }
  });
  const finalLexicon = output.lexicon;
  if (finalLexicon && hasLexiconContent(finalLexicon)) {
    await lexiconStore2.save(finalLexicon);
  }
  const entry = {
    schemaVersion: 2,
    topicId: opts.topicId,
    url: opts.url,
    title: output.topic.title,
    groupId: output.topic.groupId,
    groupName: output.topic.groupName,
    analyzedAt: Date.now(),
    postDate: (output.topic.createTime || "").slice(0, 10),
    total: output.total,
    lastCommentId: output.lastCommentId,
    stats: output.stats,
    result: output.result,
    aliases: output.aliases,
    candidateTerms: output.candidateTerms,
    topLiked: output.topLiked,
    calls: output.calls,
    tokens: output.tokens,
    ...output.costCny !== void 0 ? { costCny: output.costCny } : {},
    warnings: output.warnings,
    citations: output.citations,
    provider: { id: preset2.id, model, label: resolveProviderLabel(config, preset2) }
  };
  await history2.put(entry);
  return { ...output, history: entry };
}

// src/background/tasks.ts
var ACTIVE_STATES = ["queued", "running", "paused"];
var STORE_KEY = "tasks";
var DEFAULT_MAX = 30;
function abortError() {
  const err = new Error("\u4EFB\u52A1\u5DF2\u53D6\u6D88");
  err.name = "AbortError";
  return err;
}
var TaskRegistry = class {
  constructor(opts) {
    this.opts = opts;
    this.now = opts.now ?? (() => Date.now());
    this.persistDelay = opts.persistDelayMs ?? 800;
    this.maxTasks = opts.maxTasks ?? DEFAULT_MAX;
  }
  entries = /* @__PURE__ */ new Map();
  listeners = /* @__PURE__ */ new Set();
  seq = 0;
  now;
  persistDelay;
  maxTasks;
  loaded = false;
  // ───────────────────────── 生命周期 ─────────────────────────
  /**
   * 读回落盘快照。上次跑一半就被回收的任务一律标 interrupted——
   * 恢复不了的不能继续显示"进行中"，那是在骗用户。
   */
  async init() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const raw = await this.opts.storage.get([STORE_KEY]);
      const list = raw[STORE_KEY];
      if (!Array.isArray(list)) return;
      for (const item of list) {
        const snap = item;
        if (!snap || typeof snap.id !== "string" || typeof snap.topicId !== "string") continue;
        const interrupted = ACTIVE_STATES.includes(snap.state) || snap.state === "done" && !snap.finishedAt;
        this.entries.set(snap.id, {
          snap: interrupted ? {
            ...snap,
            state: "interrupted",
            message: "\u4EFB\u52A1\u5728\u540E\u53F0\u88AB\u6D4F\u89C8\u5668\u56DE\u6536\u4E86\uFF08Service Worker \u4F11\u7720\uFF09\u3002\u70B9\u91CD\u8BD5\u5373\u53EF\uFF0C\u5386\u53F2\u4E0D\u4F1A\u4E22\u3002",
            updatedAt: this.now()
          } : snap,
          paused: false,
          waiters: [],
          cancelled: false
        });
      }
      if (this.entries.size > 0) this.schedulePersist();
    } catch (err) {
      console.warn("[tasks] \u8BFB\u53D6\u4EFB\u52A1\u5FEB\u7167\u5931\u8D25", err);
    }
  }
  get isLoaded() {
    return this.loaded;
  }
  // ───────────────────────── 查询 ─────────────────────────
  list() {
    return [...this.entries.values()].map((e) => e.snap).sort((a, b) => b.updatedAt - a.updatedAt);
  }
  get(id) {
    return this.entries.get(id)?.snap;
  }
  /** 找这个帖子最近的一条任务（新的优先） */
  findForTopic(topicId) {
    const hits = [...this.entries.values()].filter((e) => e.snap.topicId === topicId).sort((a, b) => b.snap.updatedAt - a.snap.updatedAt);
    return hits[0]?.snap;
  }
  activeCount() {
    let n = 0;
    for (const e of this.entries.values()) if (ACTIVE_STATES.includes(e.snap.state)) n += 1;
    return n;
  }
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  // ───────────────────────── 创建 / 状态流转 ─────────────────────────
  /**
   * 同一个帖子已经有活动的任务时直接复用，避免"点两下开了两个分析、
   * 花两倍 token"。
   */
  create(input) {
    const running = [...this.entries.values()].find(
      (e) => e.snap.topicId === input.topicId && ACTIVE_STATES.includes(e.snap.state)
    );
    if (running) return { snapshot: running.snap, reused: true };
    this.seq += 1;
    const id = `${input.topicId}-${this.now().toString(36)}-${this.seq.toString(36)}`;
    const snap = {
      id,
      topicId: input.topicId,
      url: input.url,
      title: input.title ?? "",
      groupId: input.groupId ?? "",
      groupName: input.groupName ?? "",
      state: "queued",
      stage: "queued",
      message: "\u6392\u961F\u4E2D\u2026",
      percent: 0,
      trail: [],
      startedAt: this.now(),
      updatedAt: this.now(),
      batchId: input.batchId,
      tabId: input.tabId
    };
    this.entries.set(id, { snap, paused: false, waiters: [], cancelled: false });
    this.emit(snap);
    this.prune();
    this.schedulePersist();
    return { snapshot: snap, reused: false };
  }
  async pause(id) {
    const entry = this.entries.get(id);
    if (!entry) return void 0;
    if (!ACTIVE_STATES.includes(entry.snap.state)) return entry.snap;
    entry.paused = true;
    entry.snap.state = "paused";
    entry.snap.message = "\u5DF2\u6682\u505C\uFF08\u5F53\u524D\u8FD9\u4E00\u6B65\u8DD1\u5B8C\u540E\u505C\u4E0B\uFF09";
    entry.snap.updatedAt = this.now();
    this.emit(entry.snap);
    this.schedulePersist();
    return entry.snap;
  }
  async resume(id) {
    const entry = this.entries.get(id);
    if (!entry) return void 0;
    if (entry.snap.state !== "paused") return entry.snap;
    entry.paused = false;
    entry.snap.state = "running";
    entry.snap.message = "\u7EE7\u7EED\u2026";
    entry.snap.updatedAt = this.now();
    const waiters = entry.waiters.splice(0);
    for (const w of waiters) w.resolve();
    this.emit(entry.snap);
    this.schedulePersist();
    return entry.snap;
  }
  /**
   * 用户明确中止。注意：这是唯一会让分析真正中断的路径
   * （连同后台回收造成的 interrupted 一起，都是"非正常结束"）。
   */
  async cancel(id) {
    const entry = this.entries.get(id);
    if (!entry) return void 0;
    entry.cancelled = true;
    entry.paused = false;
    if (ACTIVE_STATES.includes(entry.snap.state)) {
      entry.snap.state = "cancelled";
      entry.snap.message = "\u5DF2\u4E2D\u6B62";
      entry.snap.finishedAt = this.now();
      entry.snap.updatedAt = this.now();
    }
    const waiters = entry.waiters.splice(0);
    for (const w of waiters) w.reject(abortError());
    try {
      entry.controller?.abort();
    } catch {
    }
    this.emit(entry.snap);
    this.schedulePersist();
    return entry.snap;
  }
  async clearFinished() {
    for (const [id, entry] of [...this.entries]) {
      if (!ACTIVE_STATES.includes(entry.snap.state)) this.entries.delete(id);
    }
    this.emitAll();
    this.schedulePersist();
  }
  // ───────────────────────── 执行 ─────────────────────────
  /**
   * 在任务作用域内跑一段逻辑。runner 只看到 TaskControl，
   * 不知道面板是否存在——这正是"关窗口不中断"的关键。
   */
  async run(id, runner) {
    const entry = this.entries.get(id);
    if (!entry) return void 0;
    if (entry.snap.state !== "queued" && entry.snap.state !== "interrupted") return entry.snap;
    if (entry.snap.state === "interrupted") {
      entry.snap.percent = 0;
      entry.snap.trail = [];
      entry.snap.error = void 0;
      entry.snap.finishedAt = void 0;
    }
    entry.controller = new AbortController();
    entry.cancelled = false;
    entry.paused = false;
    entry.snap.state = "running";
    entry.snap.message = "\u51C6\u5907\u4E2D\u2026";
    entry.snap.stage = "fetch-topic";
    entry.snap.startedAt = this.now();
    entry.snap.updatedAt = this.now();
    this.emit(entry.snap);
    const ctl = {
      id,
      signal: entry.controller.signal,
      checkpoint: (label) => this.checkpoint(entry, label),
      progress: (e) => {
        if (entry.cancelled) return;
        entry.snap.stage = e.stage;
        entry.snap.message = e.message;
        if (typeof e.percent === "number") entry.snap.percent = e.percent;
        if (e.message && entry.snap.trail[entry.snap.trail.length - 1] !== e.message) {
          entry.snap.trail.push(e.message);
          if (entry.snap.trail.length > 40) entry.snap.trail.shift();
        }
        entry.snap.updatedAt = this.now();
        this.emit(entry.snap);
        this.schedulePersist();
      },
      describe: (patch) => {
        if (patch.title) entry.snap.title = patch.title;
        if (patch.groupId) entry.snap.groupId = patch.groupId;
        if (patch.groupName) entry.snap.groupName = patch.groupName;
        entry.snap.updatedAt = this.now();
        this.emit(entry.snap);
      },
      isCancelled: () => entry.cancelled || entry.controller?.signal.aborted === true
    };
    try {
      const payload = await runner(ctl);
      if (entry.cancelled) {
        return entry.snap;
      }
      entry.payload = payload;
      entry.snap.payload = payload;
      entry.snap.state = "done";
      entry.snap.stage = "done";
      entry.snap.message = "\u5B8C\u6210";
      entry.snap.percent = 100;
      entry.snap.finishedAt = this.now();
      entry.snap.updatedAt = this.now();
    } catch (err) {
      const wasPaused = entry.paused;
      if (entry.cancelled) {
        entry.snap.state = "cancelled";
        entry.snap.message = "\u5DF2\u4E2D\u6B62";
      } else if (wasPaused) {
        entry.snap.state = "paused";
      } else {
        entry.snap.state = "error";
        entry.snap.message = err instanceof Error ? err.message : String(err);
        entry.snap.error = entry.snap.message;
      }
      entry.snap.finishedAt = this.now();
      entry.snap.updatedAt = this.now();
    } finally {
      entry.controller = void 0;
      this.emit(entry.snap);
      this.schedulePersist();
    }
    return entry.snap;
  }
  async update(id, patch) {
    const entry = this.entries.get(id);
    if (!entry) return void 0;
    Object.assign(entry.snap, patch, { updatedAt: this.now() });
    this.emit(entry.snap);
    this.schedulePersist();
    return entry.snap;
  }
  // ───────────────────────── 内部 ─────────────────────────
  checkpoint(entry, label) {
    if (entry.cancelled || entry.controller?.signal.aborted) return Promise.reject(abortError());
    if (!entry.paused) return Promise.resolve();
    if (label) {
      entry.snap.message = `\u5DF2\u6682\u505C\uFF08${label}\u5B8C\u6210\u540E\u505C\u4E0B\uFF09`;
    }
    return new Promise((resolve, reject) => {
      entry.waiters.push({ resolve, reject });
    });
  }
  emit(snap) {
    for (const fn of this.listeners) {
      try {
        fn(snap);
      } catch (err) {
        console.warn("[tasks] \u76D1\u542C\u5668\u5F02\u5E38", err);
      }
    }
  }
  emitAll() {
    for (const entry of this.entries.values()) this.emit(entry.snap);
  }
  prune() {
    const finished = [...this.entries.values()].filter((e) => !ACTIVE_STATES.includes(e.snap.state)).sort((a, b) => b.snap.updatedAt - a.snap.updatedAt);
    const keep = new Set(finished.slice(0, this.maxTasks).map((e) => e.snap.id));
    for (const [id, entry] of [...this.entries]) {
      if (ACTIVE_STATES.includes(entry.snap.state)) continue;
      if (!keep.has(id)) this.entries.delete(id);
    }
  }
  schedulePersist() {
    const any = [...this.entries.values()].find((e) => e.snap.id);
    if (!any) return;
    if (this.persistDelay <= 0) {
      void this.persistNow();
      return;
    }
    if (this.persistTimer) return;
    this.persistTimer = setTimeout(() => {
      this.persistTimer = void 0;
      void this.persistNow();
    }, this.persistDelay);
  }
  persistTimer;
  /** 落盘时不带 payload（历史里已有结果），只留轻量快照 */
  async persistNow() {
    const list = this.list().map((snap) => {
      const { payload: _payload, ...rest } = snap;
      return rest;
    });
    try {
      await this.opts.storage.set({ [STORE_KEY]: list });
    } catch (err) {
      console.warn("[tasks] \u843D\u76D8\u5931\u8D25", err);
    }
  }
  /** 测试用：立刻落盘并返回快照 */
  async flush() {
    await this.persistNow();
    return this.list();
  }
};

// src/background/batch.ts
var STORE_KEY2 = "batchState";
function planBatch(threads, historyTotals2) {
  const fresh = [];
  const changed = [];
  const unchanged = [];
  const empty = [];
  const seen = /* @__PURE__ */ new Set();
  for (const t of threads) {
    if (!t.topicId || seen.has(t.topicId)) continue;
    seen.add(t.topicId);
    const prev = historyTotals2.get(t.topicId);
    const prevTotal = typeof prev === "number" ? prev : null;
    const diff = prevTotal === null ? 0 : Math.max(0, Math.round(t.replies) - prevTotal);
    const item = {
      ...t,
      state: "pending",
      prevTotal,
      diff
    };
    if (Math.round(t.replies) <= 0) empty.push(item);
    else if (prevTotal === null) fresh.push(item);
    else if (diff > 0) changed.push(item);
    else unchanged.push(item);
  }
  return { fresh, changed, unchanged, empty };
}
var BatchRunner = class {
  constructor(deps) {
    this.deps = deps;
    this.itemTimeoutMs = deps.itemTimeoutMs && deps.itemTimeoutMs > 0 ? deps.itemTimeoutMs : 15 * 6e4;
    this.now = deps.now ?? (() => Date.now());
  }
  snap = null;
  controller = null;
  listeners = /* @__PURE__ */ new Set();
  stopped = false;
  paused = false;
  waiters = [];
  now;
  itemTimeoutMs;
  snapshot() {
    return this.snap;
  }
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  /** 从存储恢复：上次没跑完的一律标记 stopped，不谎报还在跑 */
  async restore() {
    try {
      const raw = await this.deps.storage.get([STORE_KEY2]);
      const snap = raw[STORE_KEY2];
      if (!snap || typeof snap.id !== "string") return null;
      if (snap.phase === "running" || snap.phase === "paused") {
        snap.phase = "stopped";
        snap.message = "\u6279\u91CF\u4EFB\u52A1\u88AB\u6D4F\u89C8\u5668\u56DE\u6536\u4E86\uFF08Service Worker \u4F11\u7720\uFF09\u3002\u5DF2\u5B8C\u6210\u7684\u5E16\u5B50\u90FD\u5728\u5386\u53F2\u91CC\uFF0C\u53EF\u4EE5\u91CD\u8BD5\u672A\u5B8C\u6210\u7684\u3002";
        snap.failedUrls = snap.items.filter((i) => i.state === "pending" || i.state === "failed" || i.state === "running").map((i) => i.url);
      }
      this.snap = snap;
      return snap;
    } catch (err) {
      console.warn("[batch] \u6062\u590D\u5931\u8D25", err);
      return null;
    }
  }
  /**
   * 开始一批。items 由调用方决定（通常是 fresh + 用户勾选要重分析的 changed）。
   */
  async start(input) {
    const items = input.resume && this.snap ? this.snap.items.map(
      (i) => i.state === "running" ? { ...i, state: "pending" } : i
    ) : input.items;
    this.snap = {
      id: `${this.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      groupId: input.groupId,
      groupName: input.groupName,
      phase: "running",
      items,
      cursor: items.findIndex((i) => i.state === "pending"),
      doneCount: items.filter((i) => i.state === "done").length,
      failedCount: 0,
      skippedCount: items.filter((i) => i.state === "skipped").length,
      message: `\u5F00\u59CB\u5206\u6790 ${items.filter((i) => i.state === "pending").length} \u4E2A\u5E16\u5B50\u2026`,
      startedAt: this.now(),
      updatedAt: this.now(),
      failedUrls: []
    };
    this.controller = new AbortController();
    this.stopped = false;
    this.paused = false;
    this.emit();
    void this.loop().catch((err) => this.fail(err));
    return this.snap;
  }
  /** 只把失败的补跑一遍 */
  async retryFailed() {
    if (!this.snap) return null;
    const items = this.snap.items.map(
      (i) => i.state === "failed" || i.state === "pending" ? { ...i, state: "pending" } : i
    );
    return this.start({
      groupId: this.snap.groupId,
      groupName: this.snap.groupName,
      items
    });
  }
  pause() {
    if (!this.snap || this.snap.phase !== "running") return this.snap;
    this.paused = true;
    this.snap.phase = "paused";
    this.snap.message = "\u5DF2\u6682\u505C\uFF08\u5F53\u524D\u5E16\u5B50\u8DD1\u5B8C\u540E\u505C\u4E0B\uFF09";
    this.emit();
    return this.snap;
  }
  resume() {
    if (!this.snap || this.snap.phase !== "paused") return this.snap;
    this.paused = false;
    this.snap.phase = "running";
    this.snap.message = "\u7EE7\u7EED\u2026";
    for (const w of this.waiters.splice(0)) w.resolve();
    this.emit();
    return this.snap;
  }
  stop() {
    if (!this.snap) return null;
    this.stopped = true;
    this.paused = false;
    if (this.snap.phase !== "done") {
      this.snap.phase = "stopped";
      this.snap.message = "\u5DF2\u505C\u6B62\uFF08\u5DF2\u5B8C\u6210\u7684\u5E16\u5B50\u90FD\u5728\u5386\u53F2\u91CC\uFF09";
      this.snap.finishedAt = this.now();
    }
    for (const w of this.waiters.splice(0)) w.reject(new Error("\u6279\u91CF\u4EFB\u52A1\u5DF2\u505C\u6B62"));
    try {
      this.controller?.abort();
    } catch {
    }
    this.emit();
    return this.snap;
  }
  // ───────────────────────── 内部 ─────────────────────────
  async loop() {
    const snap = this.snap;
    if (!snap) return;
    for (let i = 0; i < snap.items.length; i++) {
      if (this.stopped) return;
      const item = snap.items[i];
      if (!item) continue;
      if (item.state === "done" || item.state === "skipped") continue;
      try {
        await this.waitIfPaused();
      } catch (err) {
        if (this.stopped) return;
        throw err;
      }
      if (this.stopped) return;
      item.state = "running";
      snap.cursor = i;
      snap.currentSince = this.now();
      snap.message = `\u6B63\u5728\u5206\u6790 ${i + 1}/${snap.items.length}\uFF1A${item.title}`;
      this.emit();
      const itemController = new AbortController();
      const signals = [this.controller?.signal, itemController.signal].filter(
        (x) => Boolean(x)
      );
      const signal = signals.length > 1 && typeof AbortSignal.any === "function" ? AbortSignal.any(signals) : signals[0] ?? new AbortController().signal;
      let timedOut = false;
      let timer;
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => {
          timedOut = true;
          try {
            itemController.abort();
          } catch {
          }
          reject(
            new Error(
              `\u8FD9\u4E00\u5E16\u8D85\u8FC7 ${Math.round(this.itemTimeoutMs / 6e4)} \u5206\u949F\u6CA1\u6709\u7ED3\u679C\uFF0C\u5DF2\u8DF3\u8FC7\uFF08\u4E0D\u5F71\u54CD\u540E\u9762\u7684\u5E16\u5B50\uFF09`
            )
          );
        }, this.itemTimeoutMs);
      });
      try {
        const res = await Promise.race([
          this.deps.runOne(item, { batchId: snap.id, signal }),
          timeoutPromise
        ]);
        if (res.ok) {
          item.state = "done";
          item.total = res.total;
          snap.doneCount += 1;
        } else if (res.skipped) {
          item.state = "skipped";
          item.error = res.error ?? "\u5DF2\u8DF3\u8FC7";
          snap.skippedCount += 1;
        } else {
          item.state = "failed";
          item.error = res.error ?? "\u672A\u77E5\u9519\u8BEF";
          snap.failedCount += 1;
          snap.failedUrls.push(item.url);
        }
      } catch (err) {
        item.state = "failed";
        item.error = timedOut ? `\u8FD9\u4E00\u5E16\u8D85\u8FC7 ${Math.round(this.itemTimeoutMs / 6e4)} \u5206\u949F\u6CA1\u6709\u7ED3\u679C\uFF0C\u5DF2\u8DF3\u8FC7\uFF08\u4E0D\u5F71\u54CD\u540E\u9762\u7684\u5E16\u5B50\uFF09` : err instanceof Error ? err.message : String(err);
        snap.failedCount += 1;
        snap.failedUrls.push(item.url);
      } finally {
        if (timer) clearTimeout(timer);
      }
      snap.currentSince = void 0;
      snap.updatedAt = this.now();
      this.emit();
      try {
        this.deps.onItemDone?.(item, snap);
      } catch {
      }
      await this.persist();
    }
    if (this.stopped) return;
    snap.phase = "done";
    snap.finishedAt = this.now();
    snap.currentSince = void 0;
    snap.message = `\u5168\u90E8\u5B8C\u6210\uFF1A\u6210\u529F ${snap.doneCount} \xB7 \u5931\u8D25 ${snap.failedCount} \xB7 \u8DF3\u8FC7 ${snap.skippedCount}`;
    snap.updatedAt = this.now();
    this.emit();
    await this.persist();
  }
  /** loop 意外抛错时的兜底：把状态从"运行中"改成"已中断"，绝不静默卡死 */
  fail(err) {
    const snap = this.snap;
    if (!snap) return;
    snap.phase = "stopped";
    snap.message = `\u6279\u91CF\u4E2D\u65AD\uFF1A${err instanceof Error ? err.message : String(err)}`;
    snap.currentSince = void 0;
    snap.finishedAt = this.now();
    snap.updatedAt = this.now();
    this.emit();
    void this.persist();
  }
  /** storage 可能同步抛错（配额/序列化），落盘失败绝不能把循环带死 */
  persist() {
    const snap = this.snap;
    if (!snap) return Promise.resolve();
    try {
      return Promise.resolve(this.deps.storage.set({ [STORE_KEY2]: snap })).catch(() => void 0);
    } catch {
      return Promise.resolve();
    }
  }
  waitIfPaused() {
    if (!this.paused) return Promise.resolve();
    return new Promise((resolve, reject) => {
      this.waiters.push({ resolve, reject });
    });
  }
  emit() {
    if (!this.snap) return;
    for (const fn of this.listeners) {
      try {
        fn(this.snap);
      } catch (err) {
        console.warn("[batch] \u76D1\u542C\u5668\u5F02\u5E38", err);
      }
    }
  }
};

// src/shared/pinyin-table.ts
var PINYIN_START = 19968;
var PINYIN_INITIALS = "ydkqsxhwzssxqbymgcczqpssqbycdscdqldylybsgjgypzjjfgcclzzbwdwzjljpfyynwjjtmyyzwzhflyppqhgccyhynjqyxxgjx\0sdsjnjjsmhml\0rxyfsnqsyzzqzgqllyjlgyzssecykyyhqwjssggyxyqyjtwkdjhychmyxjtlxjyqbyxdldwrrjjwysrldzjpcbzjjbrcfjlbczstzfxxthtrqgybdlyccscymmrfcyqzpwwjjyfcrwfdfzqpyddwyxkyjawjffxjpdftzyhhycyswccyqsclcxxwzcxnbgnnxbxlzsqsbsjpysyzdhmdzbqbzcwdzzyytzhbtsyyfzgntnxqywqykbphglxgybfmjebjhhgqtjcysxstkzglyckglysmzxyalmeldccxgzyrjxsdltjzcqkcnnjwhjczzcqljststbnxbtyxceqxgkwjyflzqlyhjqspsfxlfpbysxxxydcczylllsjxfhjxpjbcffyabyxbhczbjyclwlczggbtssmdtjcxpthyqtgljscjfzkjzjqnlzwlslhdzbwjncjzyzsqnycqyrzcjjwybrtwpyftwexcskdzctbxhyzcayjxzcfbzzmjyxxcdczottbzljwfckszsxfyrlnygmbdthjxsqqccsbxrytsyfbjdztgbcnclcyzzpsacyzqscjcshzqydxlbpjllmqxtydzxsqjtzpxlcglqdcwjbhctdjjsfxyejjtlbgxsxjmyjjqpfzasyjncydjxkjcdjszcbartcclnjqmwnqnclllkbybzzsyhqcltwlccrshllzntylnewyzyxczxxgdkdmtcedeqtsyys\0d\0d\0\0sd\0j\0hrwnqlybglxhlgtgxbqjdz\0yjsjyjcjmrnymgrcjczgjmzmgxmmryxkjnymsgmzzymklfxmbdtgfbhcjykylpfmdxlqjjsmtqgzsjlqdldgjycalcmzcsdjllnxdjffffjczfmzffpfkhkgdpkxktacjdhhzdddrrcfqyjkqccwjdxhwjlyllzgcfcqdsmlzpbjjplsbcjggdckkdezsqcckjgcgkdjtjllzycxklqccgjcltfpcqczgwbjdqydjjbyjhsjddwgfsjgdkccctllpspkjgqjhzzljplgjgjjthjjyjzczmlzlyqbgjwmljkxzdznjqsyzmljlljkywxmkjlhskjgbmclyymkxjqlbmclkmdxxkwyxwslmlpsjqjjqxyqfjtjdxmxxllcrqbsyjbgwy\0xggbcyxpjtgpepfgdjgbhbncfjyzjkjkhxqfgqzkfhygkhdkllsdjjxpqykybnqsxqnszswhbsxwhxwbzzxdmndjbsbkbbzklylxgwxjjwaqzmywsjqlcjxxjqwjeqxscwetlzhlyyysdzpyqyzcmtlshtzcfycyxyljsdcjjagyslcllyyysglqqq\0ldxzsccccadycjysfsgbfrlszqsbxjpsjwsdrckgjlgdkzjzbdktcsyqpyhstcldj\0hmxmcgxyzhjdctmhltxzxylamohyjcltyfbqqjbfbdfehtksqhzywwcnxxcdwhhwgyjlegwdmcwgfjhcsntfydolbyghqwesjpwnmlrydzsztxyqpzgcwhhnxpyhshmdqzxztdppbfyhzhhjyfdzwkgkzbldntsxhqeegzxylzmmzyjzgszxhhkhtxexxwylyapsthxdwhzydpxagkydxbynhxkd\0jnmyhylpmgocslnzhkxxlbzzlbmlsfbhhgcgyyggbhscyajtywlxtzqcwzydqdqm\0gd\0llszhlsjzwfyhqswscelqajynytlsxthazgkzzsdhlacqtwwcdgqqtddyzbcchyqzflxpslzygpzsznglydqtbdlxjtctajdkywnsyzljhhdzcwnxyzywmhychhhxhjkzwsxhdyxlyscqydpclyzwmyp\0kxyjlkzhtyhaxqsysgxasmchkdscrswjpwxsgzjlwwschs\0hsqnhzsngndaqtbaalzzmsstdqjcjktscjaxplggjhhgoxzcxpdmmhldgtybysjmxhmrzplxjzckzxshflqxctdhxezfchzccdjtcjyxqhlxdhypjqxnlsyydzozjnyxqezysjyayjkypdgxddxsppyzndlthrhhydxzjjhtcxmctlhbynyhmhzllxnamylllpdcppxhmxdkycyrdltxjchhznxzlcclylnzsxzjzzlnn\0lwhyqsnjhxyntttkyjpychhyegkcwtwlgqrlggtgtygyhpyhylqyqgcwyqkpyyyttttlhyhlltyttsplkyzxgtwgpydqqzzdqxskcqnmjjzzbxyqmjrtffbtkhzkbjdjjkdjjtlbwfzpptkqtztgpdwntpjyfalqmkgxfdclzfhzclllladpmxdjhlcclgyhdzfgyddgcyyfgydxkssebdhykdkdkhnaxxybpbyyhxccgabdqyjxdmljcsqzllpchbsxgjyndybyqspqwjlzktddtaccbkzdyzypjzqsjnkktknjdjgyepgtlfyqkasdntcyhblgdzhbbydmjragkzyheyybjmcdtyfzjjhgcjpljhldwxjjkytcyksssmtwcttqzlpbszdtwzxgzagyxtywxlhlcpbclloqmmzsslcmbjqsdzkydczxgqjdsmcytzqqlwzqzxssfpktfqmddzdsddtdwfhtdyzjaqjqkypbdjyyxtljhdrqxlxhaydhrjlklytwhllrllrcxylbwsrszzsymkzzhhkyhxksmcsyzgcjpbzbsqlfcxxxnxkxwwmsddyq\0ggqmmyhcdcttfgyyhgstttybykjdhkyjbelhdypjqnfxfdqkzhqkzbyjtzbxhfdxbdaswhawajldyjsfhbldnndnqjtjnchxfjsrfwhzfmdrfjyhwzpdjkzyjymfcyznynxfbytfwfwygdbnzzzdnytxzemmqbsqehxfzmbmflzzsrsymjgsxwzjsprydjsjgxhjjgljjynzzjxhgjkymlpeyycxysgqzswhwlyrjlpxslcxmfswwkcctnxnynpnjszhdzeptmmwywxyysywlxjqzqxzdclaeelmcpjpclwbxsqhfwwtffjtnqjhjqdxhwlbyzcfjlnlhyyjldxhhycstdywnrjtxywdrmdrqhwqcmfjdyzmhmayxjwmyzqtxdlmrspwwchajbxtgcypxyyrrclmpamgkqjszyjrmyjsnxtplnbappypylxmyzkynldgyjzczhnlmzhhanqmpgwqtzmxxmllhgdzxyhxkrxycjmffxyhjfsbssqlqxndycannmtcjcyprrnytyqnyymbmsxndlylysljnlqysxhmllyzlzjjjkymzcsfbzxxmstbjgnxyzhlsnmcqscyznfzlxbrnnnylmnrtgzqysatswryhyjzmzdhzgzdwybsscskxsyhytsxgcqgxzzbhyxjscrhmkkbscjjyjymkqhzjfnbhmqhysnjnzybknqmclgqhwlsnzswxkhljhyybqcbfcdsxdldspfzfskjjzwzxsddxjseeegjscssmgclxxhwwyllymwwwgydkzjgggtggsycknjwnjpcxbjjtqtjwdsspjxzxnzxwmelbtfsxtllxcljxjjljsxctnswxlahhhyqrwhsycsqrybyaywjejqfwqcqqcjqgxaldbzzyjgkgxpltqyfxjltpadkyqhpmatldpdzkxmtxybhblefxdleegqdymsawhzmlftwyqxlyqzljeeyxbqqffnlyxrdsctgjgxywlkllxqkcctlhjlqmkkzgcyygllljdzgydhzwxpysjbzjdzgyzzhywyfqytyzszyezklymhjjhtsmqwyzlkyywzcsrkqyqltcxwcdrjalwskzwbdcqyncjsrszjlkcdcdtlzzzacqqwzddxyplxcbqjylzlllqdtzjjyjyjzyxnyyynxjxkgdazwyrdljyyyrjlxlldyxjcykywnqcclddnyyykyckczhjxcclgzqjgjwggcqqjysbzzxyjxj\0xjfzbsbdsfnsfpzxhdwztdmpptflzzbzdmyypqjrsdzsqzsqxbdgcpzjwdwcsqzgmzhzzmwwfybpdgphtmjthzsmmbgzmbzjcfzhfzbbzmqcfmbcmcjxlgpnjbbxgyhyyjgptzgzmqbqdcgybjxlwzkydpdymgcftpfxyztzxdzxtgkmtybbclbjaskytssqyymscxfjeglsllszbqjjjaklyldlycctsxmcwfgkkbqxlllljyxtyltyxytdpjhnhgnkbyqnfjyyzbyyessessgdyhfhwtcjbsdzjtfdmxhcnjzymqwsrxjdzjqptqbbsdjggfbkjbxdgqhmgwjjjgdllthzhhyyyyyhsxwtyyyccbdbpypzyccztjpzywcbdlfwzcwjdxxhyhlhwczxjtcclcdpxdjczczlyxjjsjbhfxwpywxzptdzzbdccjhjhmlxbqxxbylrddgjrrctttgytczwmxfytmmzcwjwxjywcskybzqccttqnhxnkxxkhkfhtswoccjybcmpzzykbnnzpbthhcdlsyddytyfjpxyngfxbyqxcbhxcbsxtyzdm\0ysnxsxlhkmzxlthdhkghxxsshqyhhcjyxglhzxcsnhekdtgqxqypkdheqtykcnymyyypkqyytjxzlthhqtbyqhxbmyhsqckwwyllhcyylnneqxqwmcfbdccmljggxdqktlxkgnqcdgzjwyjjlyhhqdttnwchhxcxwheszjydjccdbqcdgdnyxzdhcqrxcbmztqcbxwgqwyybxhmbymykdyecmkkyaqyngycslfykkqgyssqyshjgjcnxkzycxsbkyxhyylctycxqthysmgscpmmgcccccmtztasmgqzjhklosjylswtmqsyqkdzljqqyplcycztcqqpbbqjzclpkhqcyyxxdtdddsjcxffllchqxmjlwcjcxtspycxndtjshjwxdqqjckxyamylsjhmlalygxcyydmamdqmlmcznnyybzkkyflmchcmlhxrcjjhsylnmtjggzgywjxsrxcwjgjqhqzdqjdzjjzkjkgdzqgjjyjylxzhxcdqhhhestmhlfsbdjsyyshfyssczqlpbdrfrztzdkyyhsctgkwdqzrkmsynbcrxqbjyfbxpzzedzcjykbcjwhyjbqdzywnyszptdkzpfpbaztklqyhbbzpnbptyzzybhnydcpjmmcycqmzjfzzdcmnlfpbplngqjtbttajzpzbbdnjkljqylnbzqhksjznggqsczkyxchpzsnbcgzkddzqanzgjkdntlzldwjljzlywtxndjzjhxyatncbgtzcsskmnjbjytsrwxcpjwjjtkhtzplbhsnjzsyjbwbzyzlstlsbjhdwwqpslmmfbjdlajyzccjtbnnrzwqxcdslqgdsdpdzhjtqqpsqlyyjzlgnhyzlctcbjtktyczjtqkbpjlgmjzdmcsgpynjzjjyyknhrpwszxmtncszzyxhbyhyzaxywkcjdllckjjtjhgcxdxyjyczbywblwqcglzgjgqrqcczssbcrpcskydznljsqgxssjmecnstjtpbdlthzwhqwqtzexnqczgwesgssbybstscsjccgbfsdqszlccglllzghzqthcnmjgyzaznmckcstjmmzckbjygqljyjppldxrgzyxccsnhshhdznlchzjjcddcbcjxlbfqbczzwpqdnhxljcthqzjgylnlszzpcjdscqqhjqkdxkpbajyemsmjtzdxlcjyryynhjbngzzkmjxltbsllrtpylcsznxjhllhyllqqzqlxymrcwcxsljmczltzldwdjjllnzggjxppskygyggbfzpdkmwghcxmcgdxjmcjsdycabxjdlnbcddygskydqtxdjjyxmsaqazdcfslqxyjsjzylblxxwxqqzbjzlfbblylwdsljhxjyzjwtdjcyfqzqzzdzsxzzqlzcdzfchwspympqzmlpplffxjjnzzylsj\0yqzfpfzksywjjjhrdjzzxtxxglghtdxcskyswmmtcwybazbjkshfhgcxmhfqhyxxyzftsjyzbxyxpzlchmzmbxhzzssyfymncwdabazlxktcshhxkxjjzjsthygxsxyyhhhjwxkzxssbzzwwhhcwtzzzpjxsnxqqjgzyzawllcwxzfxgyxyhxmkyydwsqmnjnaycyspmjkhwcqhylajjmzxhmmcnzhbhxclxtjpltxyjhdyylttxfszhyxxsjbjyayrsmxyplckdlyhlxrlnllstyzyyqygyhhsccsmzctzcxhyqfbyyrpbflfqtntszlljmhwtcjqyzwtllmlm\0wmbzzs\0zrbpdddlgjjbxccsrzqqygwcsxfwzlxccrstdzmcyggdyqsgtjmwljmymmsyhbbjdgyxccpshxnzcsbsjwjgjmppwaffyfnxhydxzylremzgzcyhsszdlljcsqfzxxkptxzgxjjgbmyyysnbtylbnlhpfzdcyfbmgqrrmsszxysgtznnyddzcdgbjafjbdknzblcsszbsgcycjszlmlrszbzzldl\0llysxsqcqlyxzlsgkbrxbrbzcycxzjzeeyfgklzlyyhgzsgzlfjhgtgwkraajyzkzqtsshjjxdcyz\0yjlzyrzdqqhgjzxsscbtgjbbfrtjxllfqwjgslqtymblpzdxtzagbdhzzrbgjhwnjtjxlksqfsmwlldqysjtxkzscfwjlbxftzlljzllqblcqmqqcgcdfpbbhzczjlpyygjdtgwdcfczqyyyqysrclqzfklzzzgffcqnwglhjycjjszlqzzyjbjzzbpdccmhjgxdqdgdlzq\0fgpsytsdyfwwdjzhysxyycjcyhzwpbygxrylybhkjksfxtjjmmckhlltnyymsyxyzpdjjycdycwmdjjkqyrhllqxpsgtlwycljscbxjyzfnmlrgjjtyzbsyzmsjyjhgfzqmsyxrszcwtlrtqzsstkxgqggsptgcdnjsgcqcqhmxggztqydjkzdlbzsxjlhrqgggthqscpyhjhhgnygkggcmjdzllcclxqsftgzslllmlcskccbljzzszmmnytpzsxqhjcjyqxyexzqzcpshgzzysxcdfgmwqrllqxrfztlystctmjcsjjthjnxtnrztzfqrhqgllgcxszzjdjlxcytsjtlnyxhszxcgjzyqpylfhdjsbpcczgjjjqzjqdybssllcmyttmqtbhjqnnygjynqyqmzgcjkpdcgmyzhqllsllclmholzgdylfzsljcqzlylzcjeshnyllqxgjxlyjyyyxnbcljsswcqqcjyllcldqyllzllbnylgqchxyyqoxccqkyjxxhyklksxaqqccqkkkkcsgyxxyqxygwtjohthxpxxxxslcyeychzzcbwqbbwjqzscszsslzylgdesjzwmymcytsdsxxscjpqqsqylyfzychdjdzywcbtjsycjkcyddjlbdjjsodzyqysqkyxdhhgqjyohdyxwgmmmajdybbbppbcmhcbljzsmtxerxjmhqdstpjdcbssmsssthjtslmmtrcplzszmlqdsdmjmqpnqdxcfynnfsdqqyxhyaykqyddlqyyysszbydslntfgtzqbzmchdhczcwfdxtmqqsphqwwxsrgjcwtjtzzqmgwjjrjhttjbbgwzfxjhnqfxxqywyyhyscdydhhqmnmtmmchbszppzzgpmzfollcfwhmmsjzttdhlmyffytzzgzyskjjxqyjzqbhmbzclyghgfmshpcfzsnclpbqsnjyzslxjfpmtyjygbxlldlxpzjypjyhhzcywhjylsjexfsszywxkzjlladyslymqjpwxxhxsktqjezrpxxzghmhwqpwqlyjjqjjzszcfhjlchhnxjlqwzjhbmzyxbdhhypylhlhlgfwlcfyytlhjjcjmscpxstkpnhjxsntyxxtestjctlsslstdlllwwyhdhrjzsfgxssyczykwhtdhwjslhtzdqdjzxxqggyltzphcsqfzlnjtclzpfstpdynylgmjllycqhynsbchylhqyqtmzybbywrfqykjsyslzdyjmpxyyssrhzjnyqtqdfzbwwdwwrxcwhgyhxmkmyyyhmsmzhngcepmlqqmtcwctmhpxjpjjhfxyyzsjzhtybmstsyjdtqqqytlhynbyqzlcxcnzwsmylkfjxlwgbypjytysylymzcktdwlgsmzsylmpwlzwxwqzssazsyxyrhssntsrapccpwcmgdhhqzdzxfjhgzttsbjhgyzlzysmyclllybtyxhbbzjkssdmalhhycfygmqypjycqxjllljgclzgqlycjcctotyxmtmshllwcgfxymzmklpszzcxhhjyslctyjcyhxsgyxckxlzwpyjpdhjwpjpwsqqxlxxdhmrslzcyzwttcxkystzshbsccstplwsscjchjlcgcjssphylhfhhxjsxallnylmzdhzxylsxlwzykcldyahzcmgdyspjtqjzlngjpsjshctsdszlblmssmnyymjqbjhrcwtyydchqljapzwbgqybkfcmjwlzllyylszydwhxpsbcmljpscgbhxlqhyrljxyswxhxzlldfhlslymjlzyflyjycdrjlfsyzfsllcqyqfgjyhyszlylmstdjcyhbzllnwlxxygyyhhmgdhxxhhlzzjzxczzzcyqzfnjwpylcpkpyypmclqkdgxzggwqbdxzzkzfbxxlzxjtpjpttbytszzdwslchzhsltjxhqlhyxxxywzyswtmzkhlxzxzpyhgchkjfsyh\0tjrlxfjxptztwhplyxfcrhxshhkjxxyhzjdxjwylhyhmjtbflkhtxcwhcfwjzfpqrxqxcyyyjygrpxgscsxngqchkzdxhflxxhjjbyzwtqxxncyjjymswyjqrmhxzwfqsylzjzgbhynshbgttcsebhxxwxyhhxyxxsqyxmlywrgyqlxbbcljsylfcytjzyhyzawlhorjmksczjxxxyxchcytryxqjddsjfslyltsffyxlmtyjmzjyyyxltzcsxqzlhzxlwyxzhdnlxxhxjcdyhlbrlmbrllaxksllljlyxxlycrylcjcgqcmtlzllcyzzpzpcyawhjjfybdyyzsepckzdqyqpbpcjpdcyzbdbbcyydycnnpjmtmlrmfmmgwygbsjgyksmdqqqztxmkqwgxllpjgtbqcdjjjfpkjkcxbljmswmdtqjxldlppbxcwkcqqbfqjczagzgmykphyyfzykndkzmbpjyxpxthlfpnyygxjdbkxnhhjhzjxstrstldxskzysybmxjlxyslbzyslhxjpfxbqnbylljqkygzmcyzzymccsl\0lhzgwfwyxzmwcxtynhjhbyymcysbmhysmhdyshqyzchmjjmzcaahcfjbbhplxtylsxsdjgjdhkxxtxxnbhnmlngsltxmrhnlxqjxmzllyswqgdlbjhdcgjyqyymhwfmjybbbyjmjwjmdpwhxqldyapdfxxbcgjspckrssyzjmslbzzjfljjjlgxzgyxyxlszqyxbexyxhgcxbpldyhwecdwwcjmbtxchxyqxllxflyxlljlssfwdbzcmyjclmsytczbchqekcqbwlcgydblqppqzqfjqdjhymmcxtxdrmjwrhxcjzclqxdyynhyyhrslsrsywwzjymtltllgtqcjzyabtckzcjyccqljzqxalmzyyyzlwdxzxqdlljshgpjfjljhjabcqzdjgthhsstcyjlbswzlxjxrwgldlzrlzqtgsllllzlymxqgdzhgbdbhzpbrlw\0x\0bpfdwo\0\0\0hlypc\0jcc\0dwbzpbzz\0cyqxldomzblzwpdwyygdstthcsqsccrsssyslfybbntyjsydfndpthtzzmbbmxlcmyffgtjjqwftmdpjwdnlbzcmmczgbdzlqlfyfhssmjylsdchdzjwjcctljcldtljjcpddpjdssdynndbjlggjzxsxnlycybjjqycbylzcfzppgkcxzdzfztjjfgsjxzbnzyjqttyjwhtyczhymdjxttmpxsplzcdwslshxybzgtfmmcjtacbbmgdkwycyzcdszzyhflyctygwhkjyylsjcxgywjcbllcsnddbtzbsclyzczzssqdllmqyyhfllqllxfdyhabxggnywyypllsdldllbjcyxjzmlhljdxyyqytdlllbbgbfdfbbbjzzmdpjhgclgmjjpgaehhbwcqxaxhhhzchxyphjaxhlphjpgpzjqcqzgjjzzgzdmqyybdzphyhybwhazyjhykfgdpfqsdlzmljxjpgalxzdaglmdgxmmzqytxdxxpfdmmssympfmdmmkxksyzyshdzkjsysmmzzzmsydnzzczxbplstmddnmxckjmztyymzmzzmsqhhdccjemxxkljstgwlsqlyjzllsjssdbpmhnlyjczyhmxxhhzcjmdhxtkgrmxfwmcgmwkdcksxqmmmfzzydkmsclcmpcgmwspxqpzdsslcjkyxtwlgjyahzjgzqwcsnxyhmmpmlkjxmhlmlgmxctkzmjjyszjsyszhsyjzjcdajzybsdqjzgwzkgxfkdmsdjlfmehkzqkjpeypzyszcdwyjffmzjylttdzzefmzlbnpplplpbpszalltylkckqzkgenqlhagyxydpxlgsxqqwq\0kxqclhyxxmlyccwlymqysky\0hlcjnszkpyzkcqzqljbdhdjhlasqlbydwqlwdnbqcryddztjybkbwszdxdtnpjdtctqdfxqqmgnseclstbhpwslctxxlpwydzklzygzcqapllkccylbqmqczqcljslqzdjxldthpjqdljjxzqdjyzhkzljcyqdyjppypeakjyrmpcbymcxkllzllfqpylllmbsgjcysslrsysqtmxyxqqzbdzrysyztffbzzsmzqhzssccmlyxwtpzgxzjgzgsjsgkddhtqggzllbjdzlcbchyxyzhzfyxxyzymsdbzzyjgtsmtfxqyxjssdgslnmdlrytzlryylxqhtxsrtzcgzxbnqqzfhykmzjbzymkbpnlyzpblmcnqyzzdsjzhjctshhyzzjrdyzhnfxglfxslkgjtctssyllgzrzbbjzzklpkbczyslxyxbjfpnjzzxcdwxzyjxzzdjjgggrsrjkmsmzjlsjywqs\0yhqjsxpjztzlsnshrnypjtwchklbsrzlcxwjqxqkysjycztlqzybbybwkjqdwwyzcytjcjxckcwdkkzhsgkdzxwwyyjqyytcytdjlxwkcckklcclzcqqdzlqlcsfqchqhsfsmqzzllbjjzbsjhtsjdysjqjpdlzcdcwjkjzzlpycgmzwdjjbsjqzsyzyhhxcbbjydssddzncglqmbtsfcbfdzdlznfgfjgfsmptjqlmblgqcyyxbqkdjjqsrfkztjdhczklbsdzcfytplljgjhtxzcsszzxstcygkgckgyoqxjplzpbbgtgyjzgczjszlbjlsjfzgkqqjcgyczpzqtldxrjxbsxxpzxhszyclwdxjjhxmfczpfzhqhqmqgkylyhtycgfrzgnqxcgpdlbzcsczqlljblhbdcypzzppdymtzsgyhckcpzjgslclnscdsldzxbmsdlddfjmkdjdhslzxlszqpqpgjllybdszgqlbzlslkyyhzttncjyqtzzfszqztlljtyyllqllqyzqlbdzlslyyzymdfszsnhlxznczqzbbwskrfbcyzmthblgjpycnzcstlxshtzcyzlzblfeqhlxflcjlyljqcbzlzjghsstbrmhxzhjzclxfnbgxgtqjcztmsfzkjmssnxljkbhszxntnlzdntlmsjxgzjgjczxyhyhwrwwqnztnfjscpzshzjfyrdjsfscjzhjfzqzchzlxfxsbzqlzsgyfttdcszxzjbqmszkjrhxjzcgbjkhcggtjkjqglxbxfgtrtylxjxgdtsjxhjzjjcwzlcqsbtxhqgxtxxhxftsdkfjhzyjfjxrzcdlljcqsqqzjwqxswqtwgwbzcgcllqzbclmqjtzgzxzxljfrmyzflxyszxxjkxrmjdzdmmyxbsqbhgzmwfwtgmxlzbyytgzyccdxyzxswg\0yjyznbgpzjcqsyxcxrtfyzgrhztxszzthcbfclsyxzlzqmzlmplmxzjssflbysmyqsxjzxrxsqzzzssljflczjrcrxhhzxqwdshxsjjhqcxjbdynsysxjbqlpxzzpymlxzkyxlxcjlcycrxzzlldlllsjyhzxhyjwkjrwyhcpsgnrzlfzwfzznsxgxflzsxzzzbfcsyjdbrjkrdhhgxjljjtgxjxxstjtjxlyxqfcsgswmsbctlqzzwlzzkxjmltmjwhsddbxgzhdlbmyjfrzfsgclyjbpmlysmsxlszjqqhjzfxgfqfqbpxzgyyqxgztcqwyltlgwwwwhwlfsfgzjmgmgbgtjfsyzzgzyzaflsspmlbflcwbjzcljjmzlpjjlymqdmylyfbgygqzmlyzdxqyxrqqqhsxyyqqygjtyxfsfsllgnqcyhycwfhcccfxbylypllzqxxxxxkqhhxshjzcfdsczjxcpzwhhhhhapylhalpqafyhxdyllkmzqgggddesrenzltzgchyppcsqjjhclljtolnjpzljlhymheydydsqycddhgzpndzclzywllznteytgxlhslpjjbdgwxpcdntjcklkclwkllcasstknzdnqnttlyyzssysszzryljqkcgbhhcrxrzydgrgcwcgzhffbppjfzynakrgywyqpqxxfkjtszzxswzddfbbqtbgtffznpzfpzxzpjszbmqhqcyxyldkljnypkygggdcjxxeahpnzgztzcmxcxmmjxnkszqnmnlwbwwxjjrhclstmcsjdzcxxtpcnpdtnnpglllzcjlspblpgjcdtnjnlyyrszffjfqwdpgzdwmrzcclodaxnssnyzrestyjwjyjdbcfxnmwttbqlwstszgybljpxglboclgpcbjftmxzljylzxcltpnclckxtfzjswcrxsfyszdkntlbyjcyjllstgqcbxnwzxbxklylhzlqzlnzcqwgzlgzjncjgcmnzzgjdzxtzjxycyycxxjyyxjjxsssjstssttppghtcsxwzdcsyfptfbchfbblzjclzzdbxgcxlqpxkfzflsyltywbmnjhskbmddbcysccldxycddqlyjjhmqllcsgljjsyfpyycayldjantqjpwycmmgqyysxdhqmzhszxpftwwzqswqrfkjlxjqqyfbrxjhlfwjgzyqacmyfrhccybyqwlpexcczsdyrlttdmqlykmbbgmyyjprkznpbsxyxbhyzdjdnghpmfsgbwfzmfqmmbzmzzcjjlcnyxyqgmlrygqccyhzlwjgcjchgmcjjfyzzjhycfrrcmtzqzxhfqgdjxccjeaqcrjyhpljlszdjrbcqhqdzrhylyqjsymhzydwldfryhbbydtssccwbxglpzmlzztqsscpjmmxjcsjytycwhycjwynsxlpemwjnmkllswtxhyyy\0cmmcwjdqdjzglljwjnkhpzggflccsczmcbltbhbqjxqdjpdjqtghglfqawbzyzjltstdhqhctcbchflqmpwdshyytqwcnztjtlbypbpdyyyxsqkxwyyflxxncwcsybmaelykkjmzzzbrxyaqjfljpfhhhxtzzxsgqqmhspgdzqwbwpjhzjdyjcqwzkthxsqlzyymysdzgrxckkhjlwpysyscsyzlrmlqsyljxbcxtlhdqzpcycykpppnsxfyzjjrcemhszmsxlxglrwgcstlrsxbygbzgztcpldjlslylymdtmtzpalcxpxjcjwtcyyzlblxbzlqmyljpghdslssdmhmbdczsxwhamlczcpjmcnhjyjnsygchskqmzzqdllkablwjqsfmocdxjrrlyqzhjmybyqlrhetfjzfrfksryxfjdwdsxxswsqjyslyxwjhsnlxyyxhbhawhhjcxwmyljcsqlkydttxbzsxfdxgxsjkhsxxybssxdpynzwrptjzczenygcxqfjykjbdmljcmqqxloxslyxxlylljdzbtymhbfsttqqwlhogyblscalzxqlhtwrrqhlstmypyxjjxmqsjpnbryxyjllyqylthylqyfmlgljdmllhfzwkzhljmlhljklj\0tlqxylmbhhlnlsxqchxcfxxlhyhjjgbyzzkbxscqdjqdsxjzsygzhhmgsxcsymxfebcqwwrbpyyjqtyqcyjhqqzyhmwffhgzfrjfcdbxndqyzpcykhjlfrzgpbxzdbbgzqstlgdtylcqmgchhmfywlzyxkjlypjhsywmqqgqzmlzjnsqxjqsyjtcbehsxfssfxzwfllbcyyjdytdthwzzfjmqqyjlmqsxlldttkhhybfpwdyysqqrnqwlgwdebdwcyygcdlkjxtmxmyjsxhybrwfymwfrxyymxysctzzdfykmldhqdlwyqnlcryjblpsxcxywlsbrrjwxhqybhtydnhhgmmywytzcsqmdssccdalwztcpqpyjllqzyjswxwzzmmglmxclmxczmxmzsqtzppjqblpgxjzhbljjhycjsnxwcxsccdlxsyjdcqcxslqyclzxlzzxmxqrjmhrhzjphmfljlmlclqnldxzlllfypngjysxcqqdcmqjzzxhnpnxzmekmxxykyqlxsxtxjxyhwdcwdzhqyybgybcyscfgfsjnzdrzzjzxrzrqjjymcanhrjtldbpyzbstjhxxzypfdwfgzzrpymtngxzqbyxmbbfcckrpjjbjegrzgyclkhzdxkknsjkcljspjyyzlqqjybzssqlllkjbcbktylccddblsppfylgydtzjyqggkqttfcxbdkdxxhybbfytyhbclpdytgdhryrnjsbtcsnyjqhklllzslydxxwbcjqsbxbfjzjcjdzfbxxbrmlazgcsnclbjdstblfrz\0swsbxbcllxxlzdjzsjpylyxyyfqf\0fbhjjjgbygjpmmmpssczjmtlyzjxswxtyledqpjmygqzjgdjlqjwjqllsdgjgygmscljjxdtygjqjqjcjzcjgdzdshqgsjggcjhqxsnjjzzbxhsgzxcxyljxyxyydfqqjhjfxdhctxjdrxysqtjxyefyyssyxjxncyzxfxcsyszxyyschshxzzzgzzzgfjdldylnpzgyjyztyqzpbxqbdztzczyxxyhhscxshcggqhjhgxwsctmzmlhyxgebdylzkkwytjzrclekestdbcykqqsayxcjxwwgsbhjszydhcsjkqcxswxfctynydpzcczjqtzwjqdzzzqzljchlsbhbydxpsxshhezdxfptjqyzzxhyaxncfzyyhxgnxmywxtzsjbkhhgymxmxqcxtsbcqsjyxhtyylybcqlmmszmjzjllcogxzaajzyhjmchhcxzsxzdznleyjjzjbhzwzzsqtjpsxztdsxjjjznyazphhyysrrqdthzhayjyjhdzjzlswclybzyecwcycrylcxnhzydzydyjdfrjjhtrsqtxyxjrjhojynxelxsfsfjzghpzsxzszdzcqzbyyklsgsjhczshdgqgxyzgxchxzjwyqwgyhksseqzzndzfkwysstclzstsymcdhjxxyweyxczaydmpxmdsxybsqmjmzjmtzqlpjyqzcgqhxjhhhxxhlhdldjqcldwbsxfzzyyschtytyjbhecxhjkgjfxbhyzjfxhwhbdzfyzbcapnpgnydmsxhkmmmamlnbyjtmpxyjmcthjbzyfcgdyhwphftgzzezsbzegpbmdskftycmhbllhgpzjxzjgzjyjzsbbqsczzlzccstpgxmjsfdcczjzdjxcybzlfcjsazfgszlybcwzzbyzdzypswyjgxzbdsysxlgzbzfygczxbzhzftpbgzgejbstgkdmfhyzzjhzllzzgjqzlsfdjsscbzgpdlfzfzszyzyzsygcxsntxchczxtzzljfzgqsqyxzjqccccdjcdxzjyqjqcgxztdlgscxzsyjjqtcclqdqztqchqqjzyezzzpbkkdgfcjfztypqyqttyjlmbdktjcpqzjdzfpjsbnjlgyjdxjdzqkzgqkxdlbzjtcjdqbxdjjjstcjnxbxcmslyjcqmtjjwwcjjnjnlllhjcwqtbzqyczczpzzdzyddcyzdzccjgtjfcdprntctjdcqtqndtjnplzbcllctdsxkjzqdpzlbznbtjdcxfczdbccjjltqqpldcgztbbzjcqdcjwynllzlzccdwllxwzlxrxntqjczxkjlsgdfqtddglrlajjtklymkqlldzytdyyjygjwyxdxfrskstcdenqmrkqzhhqkdldazfkypbggpzrebzzykyqspegjjglkqzzzslysywyzwfqznlzhlzhwcgkypqgnpgblplrrjyxcccgyhsfzfwfzywtgzxyljczwhxzjzblfflgskhyjdeyjhlpllllcygxdrzelrhgklzzyhzlyqszzjzqljzflnbhgwlczcfjwspyxnlzlxgccpzbllcxbbbbxbbcbbcrnnzccyrbdsyldcgqyyqxygmqzwtzydyjhyfwdehzdjywlccctzyjjcdedpzdztsy\0jhdymbjnyjzlxtsstphndjxxbyxqtzqddtjtdyztgwscszqflshlglbczbhdlyzjyckwtydylbnydsdsycctyszyyebgexhqddwnygyclxtdcystqmygzasccszzddlcclzrqxyyeljsbymxshztembbllyyllytdqyshymrqxkfkbfxnxsbychxbwjyhtqbpbsbwdzylkgzskyghxzjhhxjxgnljkzlyycdclfwfghljgjybxblybxqpqgztzplncybxdjyqydymrbesjyyhkxxstmxrczzywxyhybmcflyzhqyzmqxdbxbzwzmslpdmyckfmzklzcyqyczlhxfzlydqzpzygyjyzmdxdzfyfyttqtchgsfczmlccytzxjcytjmkslpzhysnwllytpzctzzcktxdhxxtqcypksmqccyyazhtjpcylzlyjbjxtpnyljyynrxcylmmnxjsmybcsysslzylljjgyldzdpqhfzzblfndsqkczfyhhgqmrdsxycstxnqqrpyjbfcxdyqfbnxejdgyqbsrcnfyyqpghyjdyzxgrhtkyleqdzntsmgklbsgbpyszbydjzsstjzstxzbhbscsbzczptqfzmqflypybbjgszmxxdjmtsyskkbjtxhjcegbsmhyjzcxtmljyxrzzqscxxqptzhmkdxxxjcljprmyygadyskqlsadhrskqxzxztcxhztlmlwxybwsyctbhjhjfcwzsjwwtkzlxqshlyczjxemplprcgltbzztlzjcyjgdtslklpllqpjmzpapxyzlaktkdnczzbncctdqqzjyjgmctxldgcszlmlhbglkfbnwzhdxphlfmkyclgxdtwzfrjejctzhydxykshwfzcqshknmqqhtchymjdjskhxzjzbzzxympajqmcdbxlsklyynwrtsqgscbpdbsgzwyhtlkssswgzzlyytnxjgmjszsxfwnlsoztxgxlsammlbwldqcylakqcqstmycfjbslxclzjclxxksbzqzlhjphqplsxscgslnhpsfqqxtxjjzlqldxzjjzdyydjnzptfcdskjfsljhylzqjzlbthydgdjfdbyazxdzhzjnhhqbygnxjjqczmlljzkspldsclbblxklelxjlbjycxjxgcnlcqplzlznjtzljgyzdzpltqcssfdmnycxgbtjdcznbgbqyqjwgkfhtnbyqzqgbkpbbyzmtjdytblsqmbsxtbnpdxklemyycjynzdtldykzzxtdxhqshygmzsjycctayrzlpwltlkxslzcggexclfxlkjrtlqjaqzncmbqdkkcxglczjzxjhptdjjmzqykqsecqzdshhadmlzfmmzbgntjnnlhbyjbrbtmlbyjdzxltjlpldlpcqdhlhzlycblcxccjadjlmcmmsshmybhbskkbhrsxxjmxsdznzpxlbbrhgghfchgmsklltsjyycqlcskywyehywhbhqywbawykqldq\0tntkhqcgdqktgpkxhcpdhtwtmssyhbwcrwxhjmkmzngwtmlkfghkjyldyycxwhyeclqhkqhttqkhffldxqwytyydesbpkyrzpjfyyzjceqdzzylattbbfjllcxdlmjsdxegygsjqxcwbxsszpdyzcxdnyxpfzqdlyjccpltxlsxyzyrxcyyydylwwndsahjsygyhgywwaxtjzdaxysrltdpssyxfnejdxyzhlxlllzhzsjnyqyqjxyjghzgjcyjchzlycdshhsgczyjgcllnyzcjyyxnfsmwfpylcyllabwddhwdxjmcxztzpmlqzhsfhzynstlldywlslxhymmylmbwwkyxyadtxylldjpybpwfxjmmmllhafdllaflbhhhbqqltzjcqjjdjtffkmmmpymhygdcqrddwrqjxnbysnmzdbxytbjhpybygtjxaahgqdqtmbstqjkbtspkjlxrbeqqhqmjjbdjwtgtbxpgbktlgqxjjjcdhxqdwjlwrfmqgwqhckryswgbtgygbwsdwdwrfhwytjjxxxjyzyslphyypayxhydqqxshxyxeskqhywbdddpplcjlhqeewjksyykdyplfjthkjltcyjhhjttbltzzcdlthqkcjqysteeywkyzyxxyysddjkllpwmcyhqgxyhcrmbxpllnqydqhxsxxwgdqbshyllpjjjthyjkyphthyyktyezyenmdshlcrpqfbgfxzbsbtlgxxjbswyysksflxlpplbbblbsfxfyzbsjssylpbbffffsscjdstzsxtryycyffsyzyzbjtbctsbsdhrtjhbytcxyjeylxcbnebjdsysyhgsjcbxbydfzwgenyhhthjhaxfwgcstbgxklstywmtmbyxjskzsxdyjrcytwxzfhmymcxlznsdjtttxrycfyjsbsdyerxhgjxbbdeynjghxgckgscymblxjmsznskgxfbnbbthfjaafxyxfpxmyfhdttcxzzpxrsywzdlybbktyqwqjpzypzjznjpzjlztfysbttslmptzrtdxqsjehbzylzdhljsqmlhtxtjecxslzzspktlzkqqyfsygywpcpqfhqhytqxzkrsgtgsqczlptxcdyyzssqzslxlzmacpcqbzyxhbsxlzdltcdjtylzjyytpzylltxjsjxhlbmytxcqrblzssfjzztnjydxmyjhlhpblcyxqjqqkzzscpzkswalqsplcczjsxgwwwygyatjbbctdkhxhkgtgpbkqyslbxbbckbmllxdzstbklggqkqlsbkkdfxrmdkbftpzfrtbbmfeeqgxkjpzsstlbztpszqzsjthljqlzbpmsmmsxlqqnhknblrddnhxdkddjcyygyfxgzlgsygmjqgkhbpmxyxlytqwlwgcpbmjxcyzydrjbhtdjyejshtmjsbyplwhlzffnypmhxqhpltbqpfbjwjdbygpnxtbfzjgsdctjshxeawzzylltyybwjkgxghlfkxtjtmszsqynzggswqsphtlsskmclzxyszqqxncjdqgzdlfnykljcjllzlmzznhydsshthxzlzjbbhqzwwycrdhlyqqjbeyfsjxthsrxwjhwpslmssgzttyeyqqwrslalhmjtqjsmxqbjjzjxzyzkxbyqxbjxshzssfglxyxzxfghkzszggylclsarjxhslllmzxelglxydjytlfbhbpnlyzfbbhptgjkwetzhkjjxzxxglljlstgshjjyqlqzfkcgnndjsszfdbctwwseqfhqjbsaqtgypjlbxbmmywxjslzhglzgnyfljbyfdjfrgsfmbyzhqfbwjsyfyjjphzbyyzffwodjrlmftmlbzgycqxcdjygzyyyydytydwegazyhxjlzyyhlrmgrjxzclhneljjthtbwjybjjbxjjtjteekhwslzplpsfazpqqbdlqjjtyyqlyzkdksqjyyjzldqcgjqyzjsycmraqthtejmfctyhypkmhycwjdcfhyyxwshctxrljgjshccyyyjltkttytmxgtcjtzayyoczlylbszywjytsjyhbyshfjlygjxxtmzyyltxxypzlxyjzyzyypnhmymdyylblhlsyygqllnjjymsoycbzgdlyxylcqyxtszegxhzglhwbljheyxtwqmakbpqcgyshhehqcmwyywljyjhyyzlljjylhzyhmgsljljxcjjyclycjbcpzjzjmmylcjlnqljjjlxxjmlszljqlycmmhcfmmfpqqmfxlqmcffqmmmmhmz\0fhhjgtthhkhslnchhyqdxtmmqdcydyxyqmyqylddcyyydazdcymdydlzfffmmycqcwzzmabtbyctdmndzggdftypcgcyttssffwbdtzqssystwjjhjytsxxylbyqhwwhxezxwznnqzjzjjqjccchyyxbzxzcyjtllcqxynjycyycynzzqyyyewyczdcjycchyjlbtzyycqwlpgpyllgkdldlgkgqbgychjx\0";

// src/shared/pinyin.ts
var PINYIN_END = PINYIN_START + PINYIN_INITIALS.length - 1;
var HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u{20000}-\u{2fa1f}]/u;
var ASCII_ALNUM_ALL = /^[a-z0-9]+$/;
var HAS_ALNUM = /[a-z0-9]/;
var WHITESPACE_ALL = /\s+/g;
var WHITESPACE_ONE = /\s+/;
function initialsOf(text) {
  if (!text) return "";
  let out = "";
  for (let i = 0; i < text.length; i += 1) {
    const cp = text.codePointAt(i);
    if (cp === void 0) break;
    if (cp > 65535) i += 1;
    if (cp >= PINYIN_START && cp <= PINYIN_END) {
      const initial = PINYIN_INITIALS[cp - PINYIN_START];
      if (initial && initial !== "\0") out += initial;
      continue;
    }
    if (cp >= 65 && cp <= 90) {
      out += String.fromCharCode(cp + 32);
    } else if (cp >= 97 && cp <= 122 || cp >= 48 && cp <= 57) {
      out += String.fromCharCode(cp);
    }
  }
  return out;
}
function expandAbbr(query, abbr) {
  const trimmed = query.trim();
  if (!trimmed) return "";
  const words = trimmed.split(WHITESPACE_ONE);
  if (!abbr) return words.join(" ");
  return words.map((word) => {
    const key = word.toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(abbr, key)) return word;
    return abbr[key] ?? word;
  }).join(" ");
}
function matchesSearch(haystack, query, abbr) {
  const expanded = expandAbbr(query, abbr);
  if (!expanded) return true;
  let lowerHaystack;
  let compactHaystack;
  let haystackInitials;
  const lowerHay = () => lowerHaystack ??= haystack.toLowerCase();
  const compactHay = () => compactHaystack ??= lowerHay().replace(WHITESPACE_ALL, "");
  const initialsHay = () => haystackInitials ??= initialsOf(haystack);
  for (const word of expanded.split(WHITESPACE_ONE)) {
    if (!word) continue;
    const lower = word.toLowerCase();
    const compact = lower.replace(WHITESPACE_ALL, "");
    if (compactHay().includes(compact)) continue;
    const pureAsciiAlnum = ASCII_ALNUM_ALL.test(lower);
    const hasHan = HAN.test(word);
    if (pureAsciiAlnum && initialsHay().includes(lower)) continue;
    if (hasHan && !pureAsciiAlnum && HAS_ALNUM.test(lower)) {
      const needle = initialsOf(lower);
      if (needle && initialsHay().includes(needle)) continue;
    }
    return false;
  }
  return true;
}

// src/background/logs.ts
var PREFIX = "analysisLog_";
var DEFAULT_PER_MONTH = 300;
var DEFAULT_KEEP_MONTHS = 4;
function monthKey(ts) {
  return `${PREFIX}${new Date(ts).toISOString().slice(0, 7)}`;
}
async function appendLog(deps, entry) {
  const now2 = deps.now ?? (() => Date.now());
  const time = entry.time ?? now2();
  const item = {
    id: `${time.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    time,
    level: entry.level,
    step: entry.step,
    topicId: entry.topicId,
    title: entry.title,
    detail: entry.detail
  };
  const key = monthKey(time);
  try {
    const raw = await deps.storage.get([key]);
    const list = Array.isArray(raw[key]) ? raw[key] : [];
    list.push(item);
    const cap = deps.perMonth ?? DEFAULT_PER_MONTH;
    while (list.length > cap) list.shift();
    await deps.storage.set({ [key]: list });
    await pruneOldMonths(deps, time);
  } catch (err) {
    console.warn("[logs] \u5199\u5165\u5931\u8D25", err);
  }
  return item;
}
async function pruneOldMonths(deps, now2) {
  const keep = deps.keepMonths ?? DEFAULT_KEEP_MONTHS;
  const raw = await deps.storage.get(null);
  const stale = [];
  for (const key of Object.keys(raw)) {
    if (!key.startsWith(PREFIX)) continue;
    const stamp = `${key.slice(PREFIX.length)}-01T00:00:00Z`;
    const ts = Date.parse(stamp);
    if (Number.isNaN(ts)) continue;
    const months = (now2 - ts) / (30 * 864e5);
    if (months > keep) stale.push(key);
  }
  if (stale.length === 0) return;
  const patch = {};
  for (const key of stale) patch[key] = [];
  await deps.storage.set(patch);
}
async function readLogs(deps, limit = 200) {
  const raw = await deps.storage.get(null);
  const out = [];
  for (const [key, value] of Object.entries(raw)) {
    if (!key.startsWith(PREFIX)) continue;
    if (!Array.isArray(value)) continue;
    for (const item of value) {
      if (item && typeof item.time === "number") out.push(item);
    }
  }
  return out.sort((a, b) => b.time - a.time).slice(0, limit);
}
async function clearLogs(deps) {
  const raw = await deps.storage.get(null);
  const patch = {};
  let n = 0;
  for (const [key, value] of Object.entries(raw)) {
    if (!key.startsWith(PREFIX)) continue;
    if (Array.isArray(value)) n += value.length;
    patch[key] = [];
  }
  if (Object.keys(patch).length > 0) await deps.storage.set(patch);
  return n;
}
function filterLogs(logs, query, opts = {}) {
  const level = opts.level ?? "all";
  const q = query.trim();
  return logs.filter((log) => {
    if (level !== "all" && log.level !== level) return false;
    if (!q) return true;
    const haystack = [log.step, log.title ?? "", log.topicId ?? "", log.detail ?? ""].join(" ");
    if (matchesSearch(haystack, q, opts.abbr)) return true;
    const levelWord = log.level === "error" ? "error \u9519\u8BEF \u5931\u8D25" : log.level === "warn" ? "warn \u8B66\u544A" : "info \u4FE1\u606F";
    return matchesSearch(levelWord, q, opts.abbr);
  });
}

// src/shared/export-html.ts
var DEFAULT_TITLE = "\u8C46\u74E3AI\u5206\u6790\u52A9\u624B \xB7 \u5386\u53F2\u8BB0\u5F55";
var DATA_ID = "history-data";
var MODE_LABEL = {
  chat: "\u95F2\u804A",
  event: "\u4E8B\u4EF6",
  mixed: "\u6DF7\u5408"
};
var AUTO_BACKUP_PREFIX = "douban-ai-history/\u8C46\u74E3AI\u5206\u6790\u52A9\u624B-\u81EA\u52A8\u5907\u4EFD-";
function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}
function formatDateTime(ms) {
  if (!Number.isFinite(ms)) return "\u672A\u77E5\u65F6\u95F4";
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function formatDate(ms) {
  if (!Number.isFinite(ms)) return "\u672A\u77E5\u65E5\u671F";
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function autoBackupFilename(now2 = Date.now()) {
  return `${AUTO_BACKUP_PREFIX}${formatDate(now2)}.html`;
}
function jsonForScript(value) {
  return JSON.stringify(value).replace(/<\//g, "<\\/");
}
function renderTopic(topic) {
  const entity = escapeHtml(topic.entity ?? "");
  const hotness = escapeHtml(topic.hotness ?? "");
  const desc = escapeHtml(topic.description ?? "");
  return `<li class="topic"><div class="topic-head"><span class="entity">${entity}</span><span class="hotness">${hotness}</span></div><p class="desc">${desc}</p></li>`;
}
function renderTopics(topics) {
  if (topics.length === 0) return '<p class="empty">\u672A\u63D0\u53D6\u5230\u8BDD\u9898</p>';
  return `<ol class="topics">${topics.map(renderTopic).join("")}</ol>`;
}
function renderCard(entry) {
  const result = entry.result;
  const topics = result.topics ?? [];
  const hotComments = result.hotComments ?? [];
  const highlights = result.highlights ?? [];
  const caveats = result.caveats ?? [];
  const modeLabel = MODE_LABEL[result.mode] ?? "\u672A\u77E5";
  const title = escapeHtml(entry.title ?? "");
  const heading = entry.url ? `<a href="${escapeHtml(entry.url)}" target="_blank" rel="noreferrer noopener">${title}</a>` : title;
  const group = entry.groupName ? ` \xB7 \u5C0F\u7EC4\uFF1A${escapeHtml(entry.groupName)}` : "";
  const model = entry.provider?.model ? ` \xB7 \u6A21\u578B\uFF1A${escapeHtml(entry.provider.model)}` : "";
  const hotHtml = hotComments.length === 0 ? "" : `<h3>\u9AD8\u8D5E\u8BC4\u8BBA</h3><ul class="plain">${hotComments.map(
    (c) => `<li><span class="floor">#${escapeHtml(String(c.floor))}</span>${escapeHtml(c.why ?? "")}</li>`
  ).join("")}</ul>`;
  const highlightHtml = highlights.length === 0 ? "" : `<h3>\u540D\u573A\u9762</h3><ul class="plain highlights">${highlights.map(
    (h) => `<li><span class="label">${escapeHtml(h.label ?? "")}</span><blockquote>${escapeHtml(h.quote ?? "")}</blockquote></li>`
  ).join("")}</ul>`;
  const caveatHtml = caveats.length === 0 ? "" : `<h3>\u6CE8\u610F\u4E8B\u9879</h3><ul class="plain caveats">${caveats.map((c) => `<li>${escapeHtml(c ?? "")}</li>`).join("")}</ul>`;
  return [
    '<article class="card">',
    `<h2>${heading}</h2>`,
    '<div class="badges">',
    `<span class="badge">${escapeHtml(modeLabel)}</span>`,
    `<span class="badge floors">${entry.total ?? 0} \u5C42</span>`,
    `<span class="badge topics">${topics.length} \u4E2A\u8BDD\u9898</span>`,
    "</div>",
    `<p class="meta-row">\u5206\u6790\u65F6\u95F4 ${escapeHtml(formatDateTime(entry.analyzedAt))}${group}${model}</p>`,
    `<p class="headline">${escapeHtml(result.headline ?? "")}</p>`,
    "<h3>\u8BDD\u9898</h3>",
    renderTopics(topics),
    hotHtml,
    highlightHtml,
    caveatHtml,
    "</article>"
  ].filter((line) => line !== "").join("\n");
}
var STYLE = `
:root { color-scheme: light dark; }
* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 24px 16px 48px;
  background: #f5f5f5;
  color: #1f2328;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
    "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  line-height: 1.6;
}
.page { max-width: 860px; margin: 0 auto; }
.page-head h1 { font-size: 22px; margin: 0 0 6px; }
.page-head .meta { margin: 0 0 20px; color: #6b7280; font-size: 13px; }
.card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 18px 20px;
  margin: 0 0 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, .04);
}
.card h2 { font-size: 17px; margin: 0 0 10px; }
.card h2 a { color: inherit; text-decoration: none; }
.card h2 a:hover { text-decoration: underline; }
.badges { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 10px; }
.badge {
  display: inline-block;
  font-size: 12px;
  line-height: 1;
  padding: 5px 9px;
  border-radius: 999px;
  background: #eef2ff;
  color: #3742b0;
}
.badge.floors { background: #ecfdf5; color: #047857; }
.badge.topics { background: #fff7ed; color: #b45309; }
.meta-row { font-size: 13px; color: #6b7280; margin: 0 0 12px; }
.headline {
  margin: 0 0 14px;
  padding: 10px 14px;
  border-left: 3px solid #6366f1;
  background: #f8fafc;
  border-radius: 0 8px 8px 0;
  white-space: pre-wrap;
}
h3 { font-size: 14px; margin: 16px 0 8px; }
.topics { margin: 0; padding-left: 22px; }
.topic { margin: 0 0 10px; }
.topic-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.entity { font-weight: 600; }
.hotness { font-size: 13px; }
.desc { margin: 2px 0 0; font-size: 14px; }
ul.plain { margin: 0; padding-left: 20px; font-size: 14px; }
ul.plain li { margin: 0 0 6px; }
.floor { color: #6b7280; margin-right: 6px; }
.label { display: inline-block; font-size: 12px; color: #6b7280; margin-right: 6px; }
blockquote {
  margin: 4px 0 0;
  padding: 6px 10px;
  background: #f8fafc;
  border-radius: 6px;
  font-size: 14px;
  white-space: pre-wrap;
}
.caveats { color: #92400e; }
.empty { color: #6b7280; font-size: 14px; }
.page-foot { color: #6b7280; font-size: 12px; margin-top: 24px; text-align: center; }
@media (prefers-color-scheme: dark) {
  body { background: #121212; color: #e5e7eb; }
  .page-head .meta, .meta-row, .page-foot, .floor, .label, .empty { color: #9ca3af; }
  .card { background: #1e1e1e; border-color: #333; box-shadow: none; }
  .badge { background: #2a2f4a; color: #c7d2fe; }
  .badge.floors { background: #123227; color: #6ee7b7; }
  .badge.topics { background: #3a2a12; color: #fdba74; }
  .headline { background: #171a1f; border-left-color: #818cf8; }
  blockquote { background: #171a1f; }
  .caveats { color: #fbbf24; }
}
`;
function buildHistoryHtml(entries, opts = {}) {
  const title = opts.title ?? DEFAULT_TITLE;
  const now2 = opts.now ?? Date.now();
  const autoBackup = opts.autoBackup === true;
  const safeTitle = escapeHtml(title);
  const exportedAt = escapeHtml(formatDateTime(now2));
  const cards = entries.map(renderCard).join("\n");
  const content = entries.length === 0 ? '<p class="empty">\u6682\u65E0\u5386\u53F2\u8BB0\u5F55</p>' : cards;
  const footNote = autoBackup ? `\u672C\u6587\u4EF6\u7531\u300C\u8C46\u74E3AI\u5206\u6790\u52A9\u624B\u300D\u6BCF\u65E5\u81EA\u52A8\u5907\u4EFD\u751F\u6210\u4E8E ${exportedAt}\uFF0C\u53EF\u76F4\u63A5\u91CD\u65B0\u5BFC\u5165\u6269\u5C55\u3002` : `\u672C\u6587\u4EF6\u7531\u300C\u8C46\u74E3AI\u5206\u6790\u52A9\u624B\u300D\u5BFC\u51FA\u4E8E ${exportedAt}\uFF0C\u53EF\u76F4\u63A5\u91CD\u65B0\u5BFC\u5165\u6269\u5C55\u3002`;
  return [
    "<!DOCTYPE html>",
    '<html lang="zh-CN">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${safeTitle}</title>`,
    `<style>${STYLE}</style>`,
    "</head>",
    "<body>",
    '<div class="page">',
    '<header class="page-head">',
    `<h1>${safeTitle}</h1>`,
    `<p class="meta">\u5171 ${entries.length} \u6761 \xB7 \u5BFC\u51FA\u65F6\u95F4 ${exportedAt}</p>`,
    "</header>",
    "<main>",
    content,
    "</main>",
    `<footer class="page-foot">${footNote}</footer>`,
    "</div>",
    `<script type="application/json" id="${DATA_ID}">${jsonForScript(entries)}<\/script>`,
    "</body>",
    "</html>",
    ""
  ].join("\n");
}
function attrValue(attrs, name) {
  const re = new RegExp(
    `(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`,
    "i"
  );
  const match = attrs.match(re);
  if (!match) return null;
  return match[1] ?? match[2] ?? match[3] ?? "";
}
function findHistoryScript(html) {
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let match;
  while ((match = re.exec(html)) !== null) {
    const attrs = match[1] ?? "";
    const body = match[2] ?? "";
    if (attrValue(attrs, "id") === DATA_ID) return body;
  }
  return null;
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isHistoryEntry(value) {
  if (!isRecord(value)) return false;
  return typeof value["topicId"] === "string" && typeof value["analyzedAt"] === "number";
}
function parseHistoryHtml(text) {
  const source = text.replace(/^\uFEFF/, "");
  const raw = findHistoryScript(source);
  if (raw === null) {
    throw new Error("\u6587\u4EF6\u683C\u5F0F\u4E0D\u6B63\u786E\uFF1A\u6CA1\u6709\u627E\u5230\u5386\u53F2\u6570\u636E");
  }
  let parsed;
  try {
    parsed = JSON.parse(raw.trim());
  } catch {
    throw new Error("\u6587\u4EF6\u683C\u5F0F\u4E0D\u6B63\u786E\uFF1A\u65E0\u6CD5\u89E3\u6790\u5185\u5D4C\u7684\u5386\u53F2\u6570\u636E");
  }
  if (!Array.isArray(parsed)) {
    throw new Error("\u6587\u4EF6\u91CC\u6CA1\u6709\u6709\u6548\u7684\u5386\u53F2\u8BB0\u5F55");
  }
  const entries = parsed.filter(isHistoryEntry);
  if (entries.length === 0) {
    throw new Error("\u6587\u4EF6\u91CC\u6CA1\u6709\u6709\u6548\u7684\u5386\u53F2\u8BB0\u5F55");
  }
  return entries;
}

// src/background/backup.ts
var LAST_AUTO_EXPORT = "lastAutoExport";
var LAST_EXPORT_TIME = "lastExportTime";
var DAY_MS = 24 * 60 * 60 * 1e3;
var MAX_ENTRIES = 1e5;
var DATA_URL_PREFIX = "data:text/html;charset=utf-8,";
var inFlight = null;
function errorMessage(err) {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}
async function runBackup(deps) {
  try {
    const rawNow = typeof deps.now === "function" ? deps.now() : Date.now();
    const now2 = Number.isFinite(rawNow) ? rawNow : Date.now();
    if (deps.force !== true) {
      const stored = await deps.storage.get(LAST_AUTO_EXPORT);
      const last = stored[LAST_AUTO_EXPORT];
      if (typeof last === "number" && Number.isFinite(last) && last > 0 && now2 - last < DAY_MS) {
        return { ok: true, skipped: "\u6700\u8FD1 24 \u5C0F\u65F6\u5185\u5DF2\u5907\u4EFD" };
      }
    }
    const entries = await deps.history.list(MAX_ENTRIES);
    if (entries.length === 0) {
      return { ok: false, skipped: "\u6CA1\u6709\u5386\u53F2\u8BB0\u5F55" };
    }
    const html = buildHistoryHtml(entries, { autoBackup: true, now: now2 });
    const filename = autoBackupFilename(now2);
    const url = `${DATA_URL_PREFIX}${encodeURIComponent(html)}`;
    await deps.download({ url, filename, saveAs: false });
    await deps.storage.set({ [LAST_AUTO_EXPORT]: now2, [LAST_EXPORT_TIME]: now2 });
    return { ok: true, count: entries.length, filename };
  } catch (err) {
    return { ok: false, skipped: `\u5907\u4EFD\u5931\u8D25: ${errorMessage(err)}` };
  }
}
function maybeAutoBackup(deps) {
  if (inFlight) return inFlight;
  const task = runBackup(deps);
  inFlight = task;
  void task.then(
    () => {
      inFlight = null;
    },
    () => {
      inFlight = null;
    }
  );
  return task;
}

// src/background/context-menu.ts
var LEXICON_MENU_ID = "da-add-lexicon";
function registerLexiconContextMenu(api) {
  api.removeAll(() => {
    api.create({
      id: LEXICON_MENU_ID,
      title: "\u52A0\u5165\u672C\u7EC4\u4EE3\u53F7\u8BCD\u5178",
      contexts: ["selection"]
    });
  });
}
function handleContextMenuClick(info, tab, send) {
  if (info.menuItemId !== LEXICON_MENU_ID) return false;
  const text = (info.selectionText ?? "").trim();
  if (!text || tab?.id === void 0) return false;
  send(tab.id, { type: "da:selection-add", text });
  return true;
}

// src/analysis/group-digest.ts
function pad22(n) {
  return String(n).padStart(2, "0");
}
function fmtDay(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad22(d.getMonth() + 1)}-${pad22(d.getDate())}`;
}
function inline(text) {
  return (text ?? "").replace(/\s+/g, " ").trim();
}
function buildGroupDigest(groupName, entries, opts = {}) {
  const now2 = opts.now ?? Date.now();
  const days = Math.max(1, Math.min(90, opts.days ?? 7));
  const limit = Math.max(1, Math.min(100, opts.limit ?? 20));
  const from = now2 - days * 864e5;
  const groupTotal = Math.max(0, Math.round(opts.groupTotal ?? 0));
  const useLimitOnly = (opts.limit ?? 0) > 0;
  const inWindow = entries.filter(
    (e) => Number.isFinite(e.analyzedAt) && e.analyzedAt <= now2 && (useLimitOnly || e.analyzedAt >= from)
  ).sort((a, b) => b.analyzedAt - a.analyzedAt);
  const picked = inWindow.slice(0, limit);
  const floors = picked.reduce((n, e) => n + (e.total || 0), 0);
  const likes = picked.reduce((n, e) => n + (e.likes ?? 0), 0);
  const topicMap = /* @__PURE__ */ new Map();
  for (const e of picked) {
    const seen = /* @__PURE__ */ new Set();
    for (const t of e.result.topics ?? []) {
      const entity = inline(t.entity);
      if (!entity || seen.has(entity)) continue;
      seen.add(entity);
      topicMap.set(entity, (topicMap.get(entity) ?? 0) + 1);
    }
  }
  const topics = [...topicMap.entries()].map(([entity, posts]) => ({ entity, posts })).sort((a, b) => b.posts - a.posts || a.entity.localeCompare(b.entity, "zh")).slice(0, 12);
  const clusterMap = /* @__PURE__ */ new Map();
  for (const e of picked) {
    const seen = /* @__PURE__ */ new Set();
    for (const c of e.result.opinionClusters ?? []) {
      const label = inline(c.label);
      if (!label || seen.has(label)) continue;
      seen.add(label);
      clusterMap.set(label, (clusterMap.get(label) ?? 0) + 1);
    }
  }
  const clusters = [...clusterMap.entries()].map(([label, posts]) => ({ label, posts })).filter((c) => c.posts >= 2).sort((a, b) => b.posts - a.posts || a.label.localeCompare(b.label, "zh")).slice(0, 8);
  const lines = [];
  lines.push(`# \u300C${inline(groupName) || "\u672C\u7EC4"}\u300D\u6700\u8FD1 ${days} \u5929\u6C47\u603B`, "");
  if (picked.length === 0) {
    lines.push(`> \u8FD9 ${days} \u5929\u91CC\u6CA1\u6709\u5206\u6790\u8FC7\u7684\u5E16\u5B50\u3002`, "");
    lines.push("\u5148\u53BB\u5E16\u5B50\u9875\u5206\u6790\u51E0\u7BC7\uFF0C\u6C47\u603B\u624D\u4F1A\u6709\u5185\u5BB9\uFF1B\u8FD9\u91CC\u4E0D\u4F1A\u91CD\u65B0\u8DD1\u6A21\u578B\uFF0C\u53EA\u6C47\u603B\u5DF2\u6709\u7684\u5206\u6790\u7ED3\u679C\u3002");
    lines.push("", "---", "\u7531\u300C\u8C46\u74E3AI\u5206\u6790\u52A9\u624B\u300D\u751F\u6210\uFF08\u4E0D\u8C03\u7528\u6A21\u578B\uFF0C\u4EC5\u6C47\u603B\u5DF2\u6709\u5206\u6790\uFF09");
    return {
      markdown: lines.join("\n"),
      posts: 0,
      floors: 0,
      likes: 0,
      from,
      to: now2,
      topics: [],
      clusters: [],
      missing: groupTotal
    };
  }
  lines.push(
    `> \u8986\u76D6 ${picked.length} \u4E2A\u5E16\u5B50 \xB7 ${floors} \u5C42 \xB7 ${likes > 0 ? `\u{1F44D} ${likes} \xB7 ` : ""}${fmtDay(
      picked[picked.length - 1]?.analyzedAt ?? from
    )} ~ ${fmtDay(picked[0]?.analyzedAt ?? now2)}`,
    ""
  );
  if (groupTotal > 0 && groupTotal > picked.length) {
    const missing2 = groupTotal - picked.length;
    lines.push(
      `> \u26A0\uFE0F \u672C\u7EC4\u5171 ${groupTotal} \u5E16\uFF0C\u8FD9\u91CC\u53EA\u6C47\u603B\u4E86\u5DF2\u5206\u6790\u7684 ${picked.length} \u5E16\uFF0C\u8FD8\u6709 ${missing2} \u5E16\u6CA1\u5206\u6790\uFF08\u53BB\u5E16\u5B50\u9875\u5206\u6790\u540E\u91CD\u8DD1\u8FD9\u4EFD\u6C47\u603B\uFF09\u3002`,
      ""
    );
  }
  if (topics.length > 0) {
    lines.push(`## \u70ED\u95E8\u8BDD\u9898`, "");
    for (const t of topics) lines.push(`- ${t.entity}\uFF08${t.posts} \u5E16\uFF09`);
    lines.push("");
  }
  lines.push("## \u5E16\u5B50\u901F\u89C8", "");
  for (const e of picked) {
    const meta = [e.total ? `${e.total} \u5C42` : "", e.likes ? `\u{1F44D} ${e.likes}` : ""].filter(Boolean).join(" \xB7 ");
    lines.push(`- **${inline(e.title) || "\uFF08\u65E0\u6807\u9898\uFF09"}**${meta ? `\uFF08${meta}\uFF09` : ""}`);
    const headline = inline(e.result.headline ?? "");
    if (headline) lines.push(`  ${headline}`);
  }
  lines.push("");
  if (clusters.length > 0) {
    lines.push("## \u4E89\u8BAE\u7126\u70B9", "");
    for (const c of clusters) lines.push(`- ${c.label}\uFF08${c.posts} \u5E16\uFF09`);
    lines.push("");
  }
  const caveats = [];
  const seenCaveat = /* @__PURE__ */ new Set();
  for (const e of picked) {
    for (const c of e.result.caveats ?? []) {
      const text = inline(c);
      if (!text || seenCaveat.has(text)) continue;
      seenCaveat.add(text);
      caveats.push(text);
      if (caveats.length >= 8) break;
    }
    if (caveats.length >= 8) break;
  }
  if (caveats.length > 0) {
    lines.push("## \u672A\u5B9A\u8BBA\u7684\u95EE\u9898", "");
    for (const c of caveats) lines.push(`- ${c}`);
    lines.push("");
  }
  lines.push("---", "\u7531\u300C\u8C46\u74E3AI\u5206\u6790\u52A9\u624B\u300D\u751F\u6210\uFF08\u4E0D\u8C03\u7528\u6A21\u578B\uFF0C\u4EC5\u6C47\u603B\u5DF2\u6709\u5206\u6790\uFF09");
  const missing = groupTotal > picked.length ? groupTotal - picked.length : 0;
  return {
    markdown: lines.join("\n") + "\n",
    posts: picked.length,
    floors,
    likes,
    from,
    to: now2,
    topics,
    clusters,
    missing
  };
}

// src/background/history-edit.ts
var MAX_HIDDEN_TOPICS = 50;
function applyHistoryEdit(entry, patch) {
  const next = {
    ...entry,
    result: { ...entry.result, topics: [...entry.result.topics] }
  };
  let changed = false;
  if (patch.headline !== void 0) {
    const headline = String(patch.headline).trim();
    if (!headline) return { ok: false, error: "\u7ED3\u8BBA\u4E0D\u80FD\u4E3A\u7A7A" };
    if (headline.length > 200) return { ok: false, error: "\u7ED3\u8BBA\u6700\u591A 200 \u5B57" };
    if (headline !== entry.result.headline) {
      next.result.headline = headline;
      changed = true;
    }
  }
  if (patch.note !== void 0) {
    const note = String(patch.note).trim();
    if (note.length > 500) return { ok: false, error: "\u5907\u6CE8\u6700\u591A 500 \u5B57" };
    const before = entry.note ?? "";
    if (note !== before) {
      if (note) next.note = note;
      else delete next.note;
      changed = true;
    }
  }
  if (patch.hideTopics !== void 0) {
    const indexes = [
      ...new Set(
        patch.hideTopics.filter(
          (n) => Number.isInteger(n) && n >= 0 && n < entry.result.topics.length
        )
      )
    ].sort((a, b) => a - b);
    if (indexes.length > 0) {
      const hidden = indexes.map((i) => entry.result.topics[i]);
      next.hiddenTopics = [...entry.hiddenTopics ?? [], ...hidden].slice(-MAX_HIDDEN_TOPICS);
      for (const i of [...indexes].sort((a, b) => b - a)) next.result.topics.splice(i, 1);
      changed = true;
    }
  }
  if (patch.restoreTopics !== void 0) {
    const pool = [...entry.hiddenTopics ?? []];
    const indexes = [
      ...new Set(
        patch.restoreTopics.filter((n) => Number.isInteger(n) && n >= 0 && n < pool.length)
      )
    ].sort((a, b) => a - b);
    if (indexes.length > 0) {
      const restored = indexes.map((i) => pool[i]);
      next.result.topics = [...entry.result.topics, ...restored];
      const keep = pool.filter((_, i) => !indexes.includes(i));
      if (keep.length > 0) next.hiddenTopics = keep;
      else delete next.hiddenTopics;
      changed = true;
    }
  }
  if (!changed) return { ok: true, entry, changed: false };
  next.editedAt = Date.now();
  return { ok: true, entry: next, changed: true };
}

// src/background/followup-fetch.ts
var defaultSleep2 = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function fetchThreadWithRetry(deps, topicId) {
  const sleep = deps.sleep ?? defaultSleep2;
  const delay = deps.retryDelayMs ?? 1500;
  const once = async () => {
    const topic = await deps.client.getTopic(topicId);
    const got = await deps.client.allComments(topicId);
    if (!got || !Array.isArray(got.comments) || got.comments.length === 0) return null;
    return { title: topic.title, comments: got.comments };
  };
  try {
    const first = await once();
    if (first) return first;
  } catch {
  }
  await sleep(delay);
  try {
    return await once();
  } catch {
    return null;
  }
}

// src/background/followup-store.ts
var MAX_FOLLOWUPS = 20;
function appendFollowup(existing, input, now2 = Date.now()) {
  const q = String(input.q ?? "").trim();
  const a = String(input.a ?? "").trim();
  if (!q || !a) return existing ?? [];
  const record = {
    q,
    a,
    citations: (input.citations ?? []).filter(
      (c) => Number.isFinite(c.floor) && c.floor > 0
    ),
    at: now2
  };
  const rest = (existing ?? []).filter((f) => !(f.q === q && f.a === a));
  return [record, ...rest].slice(0, MAX_FOLLOWUPS);
}

// src/analysis/followup.ts
function queryTerms(question) {
  const terms = /* @__PURE__ */ new Set();
  for (const run of question.match(/[\u4e00-\u9fff]{2,}/g) ?? []) {
    const max = Math.min(4, run.length);
    for (let n = 2; n <= max; n += 1) {
      for (let i = 0; i + n <= run.length; i += 1) terms.add(run.slice(i, i + n));
    }
  }
  for (const token of question.match(/[A-Za-z][A-Za-z0-9]{1,}/g) ?? []) {
    terms.add(token.toLowerCase());
  }
  return [...terms];
}
function mentionedFloors(question) {
  const out = /* @__PURE__ */ new Set();
  for (const m of question.matchAll(/(?:#|第\s*)(\d{1,6})\s*(?:楼|层)?|(\d{1,6})\s*(?:楼|层)/g)) {
    const n = Number(m[1] ?? m[2]);
    if (Number.isFinite(n) && n > 0) out.add(n);
  }
  return [...out];
}
function selectFloors(comments, question, limit, thread) {
  const caps = Math.max(1, limit);
  const terms = queryTerms(question);
  const want = mentionedFloors(question);
  const scored = comments.map((c) => {
    let score = 0;
    if (want.includes(c.floor)) score += 100;
    for (const t of terms) {
      if (c.text.includes(t)) score += 1;
      else if (c.authorName.includes(t)) score += 1;
    }
    if (c.likes > 0) score += Math.min(2, Math.log2(c.likes + 1));
    return {
      threadId: thread.id,
      threadTitle: thread.title,
      floor: c.floor,
      authorName: c.authorName,
      text: c.text,
      score
    };
  });
  const picked = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  if (picked.length === 0) {
    return comments.slice(-Math.min(caps, comments.length)).map((c) => ({
      threadId: thread.id,
      threadTitle: thread.title,
      floor: c.floor,
      authorName: c.authorName,
      text: c.text,
      score: 0
    }));
  }
  return picked.slice(0, caps).sort((a, b) => a.floor - b.floor);
}
function buildFollowupPrompt(input) {
  const system = `\u4F60\u662F\u8C46\u74E3\u5C0F\u7EC4\u8BA8\u8BBA\u7684\u95EE\u7B54\u52A9\u624B\u3002

\u53EA\u56DE\u7B54\u7528\u6237\u7684\u95EE\u9898\uFF0C\u4F9D\u636E\u662F\u4E0B\u9762\u7ED9\u51FA\u7684\u697C\u5C42\u539F\u6587\u3002

\u3010\u94C1\u5F8B\u3011
- \u53EA\u80FD\u4F7F\u7528\u7ED9\u51FA\u7684\u697C\u5C42\uFF0C\u4E0D\u8981\u8865\u5145\u5916\u90E8\u77E5\u8BC6\uFF0C\u4E0D\u8981\u8111\u8865
- \u6BCF\u4E2A\u4E8B\u5B9E\u6027\u7ED3\u8BBA\u540E\u9762\u7528 #\u697C\u5C42 \u6807\u6CE8\u51FA\u5904\uFF08\u5982 #812\uFF09
- \u697C\u5C42\u91CC\u6CA1\u6709\u7B54\u6848\u65F6\u660E\u786E\u8BF4\u300C\u697C\u91CC\u6CA1\u6709\u63D0\u5230\u300D\uFF0C\u4E0D\u8981\u731C
- \u4E0D\u8981\u6574\u6BB5\u590D\u8FF0\u697C\u5C42\uFF0C\u4E00\u53E5\u8BDD\u6982\u62EC\u5E76\u7ED9\u5F15\u7528
- \u8F93\u51FA Markdown\uFF0C\u7B80\u6D01\u5206\u70B9\uFF1B\u4E0D\u8981\u5199"\u7EFC\u4E0A\u6240\u8FF0""\u5F15\u53D1\u70ED\u8BAE"\u8FD9\u7C7B\u7A7A\u8BDD`;
  const context = input.context?.headline ? `\u4E0A\u6B21\u5206\u6790\u7684\u7ED3\u8BBA\uFF1A${input.context.headline}${input.context.topics && input.context.topics.length > 0 ? `
\u6D89\u53CA\u8BDD\u9898\uFF1A${input.context.topics.join("\u3001")}` : ""}
` : "";
  const titles = input.threadTitles ?? {};
  const multi = Object.keys(titles).length > 1;
  const lines = input.floors.map((f) => {
    const from = titles[f.threadId] ?? f.threadTitle;
    return multi && from ? `#${f.floor}\uFF08\u51FA\u81EA\u300A${from}\u300B\uFF09${f.authorName}: ${f.text}` : `#${f.floor} ${f.authorName}: ${f.text}`;
  }).join("\n");
  return {
    system,
    user: `${context}\u76F8\u5173\u697C\u5C42\uFF08\u5171 ${input.floors.length} \u5C42\uFF0C\u6309\u76F8\u5173\u5EA6\u6311\u9009\uFF09\uFF1A
${lines || "\uFF08\u6CA1\u6709\u4EFB\u4F55\u76F8\u5173\u697C\u5C42\uFF09"}

\u95EE\u9898\uFF1A${input.question}`
  };
}
function extractFloorCitations(answer, floors) {
  const available = /* @__PURE__ */ new Map();
  for (const f of floors) if (!available.has(f.floor)) available.set(f.floor, f);
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const m of answer.matchAll(/(?:#|第\s*)(\d{1,6})\s*(?:楼|层)?|(\d{1,6})\s*(?:楼|层)/g)) {
    const n = Number(m[1] ?? m[2]);
    if (!Number.isFinite(n) || seen.has(n)) continue;
    const hit = available.get(n);
    if (!hit) continue;
    seen.add(n);
    out.push({ floor: n, excerpt: hit.text.slice(0, 60) });
  }
  return out;
}
function pickRelatedThreads(entries, question, limit, excludeTopicId) {
  const terms = queryTerms(question);
  const scored = entries.filter((e) => e.topicId !== excludeTopicId).map((e) => {
    const title = e.title.toLowerCase();
    const extra = (e.keywords ?? []).join(" ").toLowerCase();
    let score = 0;
    for (const t of terms) {
      if (title.includes(t)) score += 2;
      else if (extra.includes(t)) score += 1;
    }
    return { ...e, score };
  }).filter((e) => e.score > 0).sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.max(0, limit)).map(({ topicId, title }) => ({ topicId, title }));
}

// src/providers/free-preset.ts
var KEY_CHUNKS = [
  "1MyKlvWVn++Sl/Do4f3mleKR",
  "9sWe4dXhlv/A4urhyJ6S35fr",
  "0PTt0tDBxuLhkfTkzJbmktTU",
  "0g=="
];
var XOR_BYTE = 167;
var FREE_PRESET = {
  targetId: "custom:https://api-maas.teleai.com.cn/v1",
  label: "\u5929\u7FFCAI \u514D\u8D39\u9884\u8BBE",
  baseUrl: "https://api-maas.teleai.com.cn/v1",
  model: "xing4.1-preview"
};
function freePresetKey() {
  const bin = atob(KEY_CHUNKS.join(""));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = bytes[i] ^ XOR_BYTE;
  return new TextDecoder().decode(bytes);
}
function freePresetTarget() {
  return {
    id: FREE_PRESET.targetId,
    providerId: "custom",
    label: FREE_PRESET.label,
    baseUrl: FREE_PRESET.baseUrl,
    model: FREE_PRESET.model,
    lastUsedAt: Date.now()
  };
}
function buildFreePresetPatch(config, activate) {
  const existing = config.targets.find((t) => t.id === FREE_PRESET.targetId);
  const keyId = FREE_PRESET.targetId;
  const needsKey = !config.keys[keyId];
  const normalize = (url) => url.trim().replace(/\/+$/, "").replace(/\/(?:chat\/completions|completions)$/i, "");
  const activeSame = config.providerId === "custom" && normalize(config.baseUrl) === FREE_PRESET.baseUrl;
  if (existing && !needsKey && !activate && !activeSame) return null;
  const target = freePresetTarget();
  const targets = existing ? config.targets.map((t) => t.id === target.id ? { ...t, ...target } : t) : [...config.targets, target];
  const patch = { targets };
  if (needsKey) patch.keys = { ...config.keys, [keyId]: freePresetKey() };
  if (activate || activeSame) {
    patch.providerId = "custom";
    patch.baseUrl = FREE_PRESET.baseUrl;
    patch.model = FREE_PRESET.model;
    patch.protocol = "openai";
    patch.auth = "bearer";
  }
  return patch;
}

// src/background/index.ts
function toHistorySummaryRow(e) {
  return {
    topicId: e.topicId,
    title: e.title,
    url: e.url,
    groupId: e.groupId,
    groupName: e.groupName,
    analyzedAt: e.analyzedAt,
    total: e.total,
    headline: e.result.headline,
    mode: e.result.mode,
    topicCount: e.result.topics.length,
    topEntities: e.result.topics.slice(0, 5).map((t) => t.entity),
    hotComments: e.result.hotComments.slice(0, 3).map((h) => h.why),
    highlights: e.result.highlights.slice(0, 5).map((h) => h.quote),
    postDate: e.postDate
  };
}
var rawHistory = new IdbHistoryStore();
var cachedHistoryRows = null;
var history = {
  get: (topicId) => rawHistory.get(topicId),
  list: (limit) => rawHistory.list(limit),
  count: () => rawHistory.count(),
  async put(entry) {
    cachedHistoryRows = null;
    await rawHistory.put(entry);
  },
  async remove(topicId) {
    if (cachedHistoryRows) {
      cachedHistoryRows = cachedHistoryRows.filter((r) => r.topicId !== topicId);
    }
    await rawHistory.remove(topicId);
  },
  async clear() {
    cachedHistoryRows = [];
    await rawHistory.clear();
  }
};
var editUndo = /* @__PURE__ */ new Map();
var storage = chromeStorage();
var lexiconStore = chromeLexiconStore(storage);
var snapshotStore = chromeLexiconSnapshotStore(storage);
var tasks = new TaskRegistry({ storage });
var logDeps = { storage };
var batchConfig = null;
var batch = new BatchRunner({
  storage,
  runOne: async (thread, ctx) => {
    void appendLog(logDeps, {
      level: "info",
      step: "batch-item",
      topicId: thread.topicId,
      title: thread.title,
      detail: "\u5F00\u59CB"
    });
    try {
      const probe = new DoubanClient({ fetchImpl: doubanFetchVia(batchTabId) });
      const topic = await probe.getTopic(thread.topicId);
      if (topic.commentsCount === 0) {
        void appendLog(logDeps, {
          level: "warn",
          step: "batch-item",
          topicId: thread.topicId,
          title: thread.title,
          detail: "0 \u56DE\u590D\uFF08\u53EF\u80FD\u5DF2\u5173\u95ED\uFF09\uFF0C\u8DF3\u8FC7"
        });
        return { ok: false, skipped: true, error: "0 \u56DE\u590D\uFF08\u53EF\u80FD\u5DF2\u88AB\u7AD9\u65B9\u5173\u95ED\uFF09\uFF0C\u5DF2\u8DF3\u8FC7" };
      }
    } catch (err) {
      if (err instanceof DoubanError && (err.code === "not-found" || err.code === "forbidden")) {
        const reason = err.code === "not-found" ? "\u8BDD\u9898\u5DF2\u5220\u9664\uFF0C\u5DF2\u8DF3\u8FC7" : "\u65E0\u6743\u9650\u8BBF\u95EE\uFF08\u79C1\u5BC6/\u5DF2\u5173\u95ED\uFF09\uFF0C\u5DF2\u8DF3\u8FC7";
        void appendLog(logDeps, {
          level: "warn",
          step: "batch-item",
          topicId: thread.topicId,
          title: thread.title,
          detail: reason
        });
        return { ok: false, skipped: true, error: reason };
      }
    }
    const attempt = async () => {
      const result = await analyzeTopic({
        topicId: thread.topicId,
        url: thread.url,
        title: thread.title,
        tabId: batchTabId,
        batchId: ctx.batchId,
        signal: ctx.signal,
        config: batchConfig ?? void 0
      });
      return { ok: true, total: result.total };
    };
    try {
      const out = await attempt();
      void appendLog(logDeps, {
        level: "info",
        step: "batch-item",
        topicId: thread.topicId,
        title: thread.title,
        detail: `\u5B8C\u6210 ${out.total} \u5C42`
      });
      return { ...out, ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const transient = /超时|timed?\s?out|aborted|abort|限流|429|网络|network|socket|ECONN/i.test(
        message
      );
      if (/没有返回任何可读楼层|没有足够内容/.test(message)) {
        void appendLog(logDeps, {
          level: "warn",
          step: "batch-item",
          topicId: thread.topicId,
          title: thread.title,
          detail: `\u65E0\u53EF\u8BFB\u697C\u5C42\uFF0C\u8DF3\u8FC7\uFF1A${message}`
        });
        return { ok: false, skipped: true, error: "\u6CA1\u6709\u53EF\u8BFB\u697C\u5C42\uFF08\u53EF\u80FD\u5DF2\u5173\u95ED/\u88AB\u6298\u53E0\uFF09\uFF0C\u5DF2\u8DF3\u8FC7" };
      }
      const permanent = err instanceof DoubanError && (err.code === "not-found" || err.code === "forbidden");
      if (permanent) {
        const reason = err.code === "not-found" ? "\u8BDD\u9898\u5DF2\u5220\u9664\uFF0C\u5DF2\u8DF3\u8FC7" : "\u65E0\u6743\u9650\u8BBF\u95EE\uFF08\u79C1\u5BC6/\u5DF2\u5173\u95ED\uFF09\uFF0C\u5DF2\u8DF3\u8FC7";
        void appendLog(logDeps, {
          level: "warn",
          step: "batch-item",
          topicId: thread.topicId,
          title: thread.title,
          detail: reason
        });
        return { ok: false, skipped: true, error: reason };
      }
      if (transient && !ctx.signal.aborted) {
        void appendLog(logDeps, {
          level: "warn",
          step: "batch-item",
          topicId: thread.topicId,
          title: thread.title,
          detail: `\u7B2C\u4E00\u6B21\u5931\u8D25\uFF08${message}\uFF09\uFF0C3 \u79D2\u540E\u91CD\u8BD5\u4E00\u6B21`
        });
        await new Promise((r) => setTimeout(r, 3e3));
        try {
          const out = await attempt();
          return { ...out, ok: true };
        } catch (err2) {
          const message2 = err2 instanceof Error ? err2.message : String(err2);
          void appendLog(logDeps, {
            level: "error",
            step: "batch-item",
            topicId: thread.topicId,
            title: thread.title,
            detail: `\u91CD\u8BD5\u4ECD\u5931\u8D25\uFF1A${message2}`
          });
          return { ok: false, error: message2 };
        }
      }
      void appendLog(logDeps, {
        level: "error",
        step: "batch-item",
        topicId: thread.topicId,
        title: thread.title,
        detail: message
      });
      return { ok: false, error: message };
    }
  },
  onItemDone: (item, snap) => {
    broadcastBatch(snap);
    if (item.state === "failed") {
      console.warn("[batch] \u5931\u8D25", item.url, item.error);
    }
  }
});
var batchTabId;
void (async () => {
  await tasks.init();
  await batch.restore();
})();
tasks.subscribe((snap) => broadcastTask(snap));
batch.subscribe((snap) => broadcastBatch(snap));
var contextMenuApi = {
  removeAll: (cb) => chrome.contextMenus.removeAll(cb),
  create: (props) => chrome.contextMenus.create({ id: props.id, title: props.title, contexts: props.contexts })
};
try {
  registerLexiconContextMenu(contextMenuApi);
  chrome.contextMenus.onClicked.addListener((info, tab) => {
    handleContextMenuClick(info, tab, (tabId, message) => {
      void chrome.tabs.sendMessage(tabId, message).catch(() => void 0);
    });
  });
} catch {
}
chrome.runtime.onInstalled.addListener(async (details) => {
  try {
    registerLexiconContextMenu(contextMenuApi);
  } catch {
  }
  await runMigration();
  await logDeps.storage.set({ installedAt: Date.now() });
  try {
    const config = await loadConfig(storage);
    const activate = details.reason === "install";
    const dismissed = (await storage.get(["freePresetDismissed"]))["freePresetDismissed"];
    if (activate) await storage.set({ freePresetDismissed: false });
    else if (dismissed === true) {
    } else {
      const patch = buildFreePresetPatch(config, false);
      if (patch) await saveConfig(patch, storage);
    }
  } catch {
  }
  if (details.reason === "install" || details.reason === "update") {
    try {
      await chrome.runtime.openOptionsPage();
    } catch {
    }
  }
});
chrome.runtime.onStartup.addListener(async () => {
  await runMigration();
});
async function runMigration() {
  try {
    const raw = await storage.get(null);
    const hasV2 = Boolean(raw["configV2"]);
    const hasV1 = "aiProvider" in raw || "aiApiKey" in raw || "providerKeys" in raw || "analysisHistory" in raw;
    if (hasV2 || !hasV1) return;
    const result = migrateFromV1(raw);
    await saveConfig(result.config, storage);
    const legacy = raw["analysisHistory"];
    if (Array.isArray(legacy)) {
      let migrated = 0;
      for (const item of legacy) {
        const entry = migrateHistoryEntry(item);
        if (!entry) continue;
        const topicId = String(entry["topicId"]);
        const existing = await history.get(topicId);
        if (existing) continue;
        await history.put({
          schemaVersion: 2,
          topicId,
          url: String(entry["url"] ?? ""),
          title: String(entry["title"] ?? ""),
          analyzedAt: Number(entry["date"] ?? Date.now()),
          total: Number(entry["totalComments"] ?? 0),
          lastCommentId: "",
          stats: entry["stats"],
          result: {
            mode: "mixed",
            headline: String(entry["aiSummary"] ?? ""),
            topics: Array.isArray(entry["topTopics"]) ? entry["topTopics"].map((name) => ({
              entity: name.split(/[:：]/)[0] ?? name,
              description: name,
              hotness: "\u{1F525}",
              sentiment: "neutral",
              citations: []
            })) : [],
            hotComments: [],
            highlights: [],
            caveats: ["\u7531\u65E7\u7248\u672C\u8BB0\u5F55\u8FC1\u79FB\u800C\u6765\uFF0C\u7F3A\u5C11\u7EDF\u8BA1\u6570\u636E"]
          },
          aliases: { groups: [] },
          groupId: "",
          groupName: "",
          provider: { id: "legacy", model: "" }
        });
        migrated += 1;
      }
      console.log(`[migrate] \u8FC1\u79FB ${migrated} \u6761\u5386\u53F2\u8BB0\u5F55`);
    }
  } catch (err) {
    console.warn("[migrate] \u8FC1\u79FB\u5931\u8D25\uFF08\u4E0D\u5F71\u54CD\u4F7F\u7528\uFF09", err);
  }
}
var watchers = /* @__PURE__ */ new Set();
function broadcastTask(snap) {
  for (const w of watchers) {
    if (w.topicId && w.topicId !== snap.topicId) continue;
    if (!w.topicId && !w.batchWatch) continue;
    safePost(w.port, { type: "task", task: stripPayload(snap) });
  }
}
function broadcastBatch(snap) {
  for (const w of watchers) {
    if (!w.batchWatch) continue;
    if (w.groupId && snap.groupId && w.groupId !== snap.groupId) continue;
    safePost(w.port, { type: "batch", batch: snap });
  }
}
function stripPayload(snap) {
  const { payload, ...rest } = snap;
  return rest;
}
function safePost(port, msg) {
  try {
    port.postMessage(msg);
  } catch {
  }
}
function setupFollowupPort(port) {
  let aborter = null;
  port.onMessage.addListener((msg) => {
    if (msg?.action === "cancel") {
      aborter?.abort();
      return;
    }
    if (msg?.action !== "ask") return;
    aborter?.abort();
    aborter = new AbortController();
    void runFollowup(port, msg, aborter).catch((err) => {
      safePost(port, { type: "error", error: err instanceof Error ? err.message : String(err) });
    });
  });
  port.onDisconnect.addListener(() => {
    aborter?.abort();
    void chrome.runtime.lastError;
  });
}
function fetchThread(client, topicId) {
  return fetchThreadWithRetry({ client }, topicId);
}
async function runFollowup(port, msg, aborter) {
  const question = String(msg.question ?? "").trim();
  const topicId = String(msg.topicId ?? "").trim();
  if (!question) {
    safePost(port, { type: "error", error: "\u95EE\u9898\u4E0D\u80FD\u4E3A\u7A7A" });
    return;
  }
  if (!topicId) {
    safePost(port, { type: "error", error: "\u627E\u4E0D\u5230\u5F53\u524D\u5E16\u5B50" });
    return;
  }
  const config = await loadConfig(storage);
  if (config.analysis.followupEnabled === false) {
    safePost(port, {
      type: "error",
      error: "\u8FFD\u95EE\u5DF2\u5728\u8BBE\u7F6E\u91CC\u5173\u95ED\u3002\u60F3\u7528\u7684\u8BDD\u53BB\u8BBE\u7F6E\u9875\u6253\u5F00\u300C\u5141\u8BB8\u8FFD\u95EE\u300D"
    });
    return;
  }
  const preset2 = resolvePreset(config);
  if (!await hasPermissionSafe(preset2.baseUrl)) {
    safePost(port, {
      type: "error",
      error: `\u8FD8\u6CA1\u6709\u6388\u6743\u8BBF\u95EE ${originPattern(preset2.baseUrl)}\uFF1A\u5148\u5728\u8BBE\u7F6E\u91CC\u70B9\u300C\u4FDD\u5B58\u5E76\u6388\u6743\u300D`
    });
    return;
  }
  const apiKey = resolveApiKey(config);
  const model = assertModel(config);
  const maxFloors = Math.max(5, Math.min(60, Number(config.analysis.followupMaxFloors) || 30));
  const tabId = port.sender?.tab?.id;
  const client = new DoubanClient({ fetchImpl: doubanFetchVia(tabId) });
  safePost(port, { type: "status", message: "\u6293\u53D6\u697C\u5C42\u2026" });
  const threadIds = [];
  const threadTitles = /* @__PURE__ */ new Map();
  const notes = [];
  const skipped = [];
  let mainOk = false;
  try {
    const main = await fetchThread(client, topicId);
    if (main && main.comments.length > 0) {
      mainOk = true;
      threadIds.push(topicId);
      threadTitles.set(topicId, main.title);
    }
  } catch (err) {
    notes.push(`\u672C\u5E16\u6293\u53D6\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
  }
  if (msg.scope === "group") {
    try {
      const group = await lookupGroup(topicId, tabId);
      if (group.groupId) {
        const entries = await history.list(200);
        const related = pickRelatedThreads(
          entries.filter((e) => e.groupId === group.groupId).map((e) => ({
            topicId: e.topicId,
            title: e.title,
            keywords: [e.result.headline ?? "", ...(e.result.topics ?? []).map((t) => t.entity)]
          })),
          question,
          2,
          topicId
        );
        for (const r of related) {
          threadIds.push(r.topicId);
          threadTitles.set(r.topicId, r.title);
        }
        if (related.length > 0) notes.push(`\u540C\u65F6\u68C0\u7D22 ${related.length} \u4E2A\u5386\u53F2\u5E16`);
        else notes.push("\u5386\u53F2\u91CC\u6CA1\u6709\u540C\u4E3B\u9898\u7684\u5E16\u5B50\uFF0C\u53EA\u67E5\u672C\u5E16");
      } else {
        notes.push("\u6CA1\u80FD\u786E\u5B9A\u6240\u5C5E\u5C0F\u7EC4\uFF0C\u53EA\u67E5\u672C\u5E16");
      }
    } catch {
      notes.push("\u6CA1\u80FD\u786E\u5B9A\u6240\u5C5E\u5C0F\u7EC4\uFF0C\u53EA\u67E5\u672C\u5E16");
    }
  }
  if (threadIds.length === 0) {
    const entry2 = await history.get(topicId);
    safePost(port, {
      type: "error",
      error: entry2 ? "\u8FD9\u5E16\u7684\u5386\u53F2\u8FD8\u5728\uFF0C\u4F46\u73B0\u5728\u6293\u4E0D\u5230\u697C\u5C42\uFF08\u53EF\u80FD\u5DF2\u88AB\u5173\u95ED\u3001\u6298\u53E0\u6216\u9700\u8981\u767B\u5F55\uFF09" : "\u8FD9\u5E16\u8FD8\u6CA1\u6709\u5206\u6790\u8FC7\uFF0C\u6682\u65F6\u6CA1\u6709\u53EF\u8FFD\u95EE\u7684\u5185\u5BB9",
      canAnalyze: !entry2
    });
    return;
  }
  const perThread = Math.max(3, Math.floor(maxFloors / threadIds.length));
  const floors = [];
  for (const id of threadIds) {
    if (aborter.signal.aborted) return;
    try {
      const got = await fetchThread(client, id);
      if (!got || got.comments.length === 0) {
        skipped.push(threadTitles.get(id) || id);
        continue;
      }
      floors.push(
        ...selectFloors(normalizeComments(got.comments), question, perThread, {
          id,
          title: got.title || threadTitles.get(id) || ""
        })
      );
    } catch (err) {
      skipped.push(threadTitles.get(id) || id);
      notes.push(`\u300C${threadTitles.get(id) || id}\u300D\u6293\u53D6\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
    }
    if (floors.length >= maxFloors) break;
  }
  if (skipped.length > 0) notes.push(`${skipped.length} \u4E2A\u5E16\u5B50\u6CA1\u6709\u53EF\u8BFB\u697C\u5C42\uFF0C\u5DF2\u8DF3\u8FC7`);
  const picked = floors.slice(0, maxFloors);
  if (picked.length === 0) {
    safePost(port, {
      type: "error",
      error: mainOk ? "\u6CA1\u6709\u627E\u5230\u548C\u95EE\u9898\u76F8\u5173\u7684\u697C\u5C42\uFF08\u5E16\u5B50\u53EF\u80FD\u5DF2\u88AB\u5173\u95ED\u3001\u6298\u53E0\u6216\u9700\u8981\u767B\u5F55\uFF09" : "\u8FD9\u5E16\u8FD8\u6CA1\u6709\u5206\u6790\u8FC7\uFF0C\u6682\u65F6\u6CA1\u6709\u53EF\u8FFD\u95EE\u7684\u5185\u5BB9",
      canAnalyze: !mainOk && !await history.get(topicId)
    });
    return;
  }
  const entry = await history.get(topicId);
  const prompt = buildFollowupPrompt({
    question,
    floors: picked,
    threadTitles: Object.fromEntries(threadTitles),
    context: entry ? { headline: entry.result.headline, topics: entry.result.topics.map((t) => t.entity) } : void 0
  });
  safePost(port, {
    type: "status",
    message: `\u68C0\u7D22\u5230 ${picked.length} \u5C42\u76F8\u5173\u697C\u5C42\uFF0C\u6B63\u5728\u56DE\u7B54\u2026`,
    floors: picked.length,
    threads: threadIds.length
  });
  let answer = "";
  try {
    for await (const delta of streamChat(
      {
        preset: preset2,
        apiKey,
        model,
        messages: [
          { role: "system", content: prompt.system },
          { role: "user", content: prompt.user }
        ],
        temperature: 0.2,
        maxTokens: 900,
        signal: aborter.signal
      },
      void 0,
      { timeoutMs: 12e4 }
    )) {
      answer += delta;
      safePost(port, { type: "token", text: delta });
    }
  } catch (err) {
    if (aborter.signal.aborted) {
      safePost(port, { type: "error", error: "\u5DF2\u505C\u6B62" });
      return;
    }
    throw err;
  }
  safePost(port, {
    type: "done",
    answer,
    citations: extractFloorCitations(answer, picked),
    notes,
    scope: { threads: threadIds.length, floors: picked.length }
  });
}
chrome.runtime.onConnect.addListener((port) => {
  if (port.name === "followup") {
    setupFollowupPort(port);
    return;
  }
  if (port.name !== "task-watch") return;
  const watcher = { port, batchWatch: false };
  watchers.add(watcher);
  port.onMessage.addListener((msg) => {
    if (msg.action === "ping") {
      safePost(port, { type: "pong", at: Date.now() });
      return;
    }
    if (msg.action === "watch") {
      watcher.topicId = msg.topicId;
      watcher.groupId = msg.groupId;
      watcher.batchWatch = Boolean(msg.groupId);
      if (msg.topicId) {
        const snap2 = tasks.findForTopic(msg.topicId);
        if (snap2) safePost(port, { type: "task", task: stripPayload(snap2) });
      }
      const snap = batch.snapshot();
      if (snap && watcher.batchWatch) safePost(port, { type: "batch", batch: snap });
      if (snap && msg.topicId) {
        safePost(port, { type: "batch", batch: snap });
      }
    }
  });
  port.onDisconnect.addListener(() => {
    void chrome.runtime.lastError;
    watchers.delete(watcher);
  });
});
async function analyzeTopic(input) {
  const rawConfig = input.config ?? await loadConfig(storage);
  const presetUrl = resolvePreset(rawConfig).baseUrl;
  const config = input.batchId && presetUrl.includes("api-maas.teleai.com.cn") && rawConfig.analysis.mapConcurrency > 1 ? { ...rawConfig, analysis: { ...rawConfig.analysis, mapConcurrency: 1 } } : rawConfig;
  const started = Date.now();
  void appendLog(logDeps, {
    level: "info",
    step: "start",
    topicId: input.topicId,
    title: input.title,
    detail: `${config.providerId} / ${config.model}`
  });
  const fetchImpl = doubanFetchVia(input.tabId);
  try {
    const result = await analyzeOne({
      topicId: input.topicId,
      url: input.url,
      deps: {
        config,
        storage,
        history,
        lexiconStore,
        // 豆瓣走页面代理；模型请求用扩展自己的 fetch（不经过豆瓣标签页）
        doubanFetch: fetchImpl,
        signal: input.signal,
        llmTimeoutMs: Math.max(30, config.analysis.llmTimeoutSec || 240) * 1e3,
        beforeCall: input.checkpoint,
        onProgress: (e) => {
          input.onProgress?.(e);
          if (e.stage === "map" || e.stage === "reduce" || e.stage === "fetch-comments") {
            void appendLog(logDeps, {
              level: "info",
              step: e.stage,
              topicId: input.topicId,
              title: input.title,
              detail: e.message
            });
          }
        }
      }
    });
    void appendLog(logDeps, {
      level: "info",
      step: "done",
      topicId: input.topicId,
      title: result.topic.title,
      detail: `${result.total} \u5C42 \xB7 ${Date.now() - started}ms \xB7 ${result.calls} \u6B21\u8C03\u7528`
    });
    if (input.tabId && !input.batchId) {
      const pages = Math.max(1, Math.ceil(result.total / 100));
      void chrome.action.setBadgeText({ tabId: input.tabId, text: pages > 999 ? "999+" : String(pages) }).catch(() => void 0);
      void chrome.action.setBadgeBackgroundColor({ tabId: input.tabId, color: "#00B51D" }).catch(() => void 0);
    }
    return result;
  } catch (err) {
    void appendLog(logDeps, {
      level: "error",
      step: "error",
      topicId: input.topicId,
      title: input.title,
      detail: err instanceof Error ? err.message : String(err)
    });
    throw err;
  }
}
function toPayload(result, url) {
  return {
    result: result.result,
    stats: result.stats,
    citations: result.citations,
    topLiked: result.topLiked,
    aliases: result.aliases,
    lexiconHits: result.lexiconHits,
    lexiconSuggestions: result.lexicon ? result.lexicon.entries.filter((e) => e.status === "suggested" && !e.archived).length : 0,
    groupId: result.topic.groupId,
    groupName: result.topic.groupName,
    title: result.topic.title,
    url,
    total: result.total,
    lastCommentId: result.lastCommentId,
    incremental: result.incremental,
    mode: result.mode,
    warnings: result.warnings,
    calls: result.calls,
    tokens: result.tokens,
    ...result.history.costCny !== void 0 ? { costCny: result.history.costCny } : {},
    analyzedAt: result.history.analyzedAt,
    postDate: result.topic.createTime,
    provider: result.history.provider
  };
}
var MAX_ACTIVE_TASKS = 1;
var pendingRuns = /* @__PURE__ */ new Map();
function launchTask(id, runFn) {
  const active = tasks.list().filter((t) => t.id !== id && ACTIVE_STATES.includes(t.state) && t.state !== "queued");
  if (active.length >= MAX_ACTIVE_TASKS) {
    pendingRuns.set(id, runFn);
    void tasks.update(id, {
      state: "queued",
      message: `\u6392\u961F\u4E2D\u2026\uFF08\u524D\u9762\u8FD8\u6709 ${active.length} \u4E2A\u4EFB\u52A1\uFF09`
    }).then(() => void 0, () => void 0);
    return;
  }
  void tasks.run(id, runFn).then(() => drainQueue(), () => drainQueue());
}
function drainQueue() {
  if (pendingRuns.size === 0) return;
  const running = tasks.list().filter((t) => t.state === "running");
  if (running.length >= MAX_ACTIVE_TASKS) return;
  for (const [id, runFn] of [...pendingRuns]) {
    const snap = tasks.get(id);
    if (!snap) {
      pendingRuns.delete(id);
      continue;
    }
    if (snap.state !== "queued") continue;
    pendingRuns.delete(id);
    void tasks.run(id, runFn).then(() => drainQueue(), () => drainQueue());
    return;
  }
}
async function startTask(input) {
  let config = await loadConfig(storage);
  if (input.settings) {
    await saveConfig({ analysis: { ...config.analysis, ...input.settings } }, storage);
    config = await loadConfig(storage);
  }
  const { snapshot, reused } = tasks.create({
    topicId: input.topicId,
    url: input.url,
    title: input.title,
    tabId: input.tabId
  });
  if (reused) {
    return { ok: true, task: stripPayload(snapshot), reused: true };
  }
  launchTask(snapshot.id, async (ctl) => {
    await ctl.checkpoint("\u5F00\u59CB\u524D");
    const result = await analyzeTopic({
      topicId: input.topicId,
      url: input.url,
      title: input.title,
      tabId: input.tabId,
      config,
      signal: ctl.signal,
      checkpoint: (label) => ctl.checkpoint(label),
      onProgress: (e) => {
        ctl.progress(e);
        if (e.stage === "fetch-topic" || e.stage === "normalize") {
          ctl.describe({
            title: e.message.includes("\u300A") ? e.message : void 0
          });
        }
      }
    });
    ctl.describe({
      title: result.topic.title,
      groupId: result.topic.groupId,
      groupName: result.topic.groupName
    });
    const payload = toPayload(result, input.url);
    return payload;
  });
  return { ok: true, task: stripPayload(snapshot), reused: false };
}
function doubanFetchVia(preferredTabId) {
  let goodTab;
  return async (url, init) => {
    const tried = /* @__PURE__ */ new Set();
    const candidates = [];
    if (goodTab !== void 0) candidates.push(goodTab);
    if (preferredTabId !== void 0) candidates.push(preferredTabId);
    try {
      const tabs = await chrome.tabs.query({
        url: ["https://www.douban.com/*", "https://m.douban.com/*"]
      });
      for (const t of tabs) if (t.id !== void 0) candidates.push(t.id);
    } catch {
    }
    for (const tabId of candidates) {
      if (tried.has(tabId)) continue;
      tried.add(tabId);
      try {
        const res = await chrome.tabs.sendMessage(tabId, { type: "douban:fetch", url });
        if (res?.ok && typeof res.status === "number" && typeof res.body === "string") {
          goodTab = tabId;
          return new Response(res.body, { status: res.status });
        }
      } catch {
      }
    }
    const timeout = AbortSignal.timeout(3e4);
    const outer = init?.signal;
    const signal = outer && typeof AbortSignal.any === "function" ? AbortSignal.any([outer, timeout]) : outer ?? timeout;
    return fetch(url, { ...init, signal });
  };
}
var groupCache = /* @__PURE__ */ new Map();
async function lookupGroup(topicId, tabId) {
  const cached = groupCache.get(topicId);
  if (cached) return cached;
  const client = new DoubanClient({ fetchImpl: doubanFetchVia(tabId) });
  const topic = await client.getTopic(topicId);
  const dateMatch = String(topic.createTime ?? "").match(/^(\d{4}-\d{2}-\d{2})/);
  const info = {
    groupId: topic.groupId,
    groupName: topic.groupName,
    title: topic.title,
    postDate: dateMatch?.[1] ?? ""
  };
  groupCache.set(topicId, info);
  return info;
}
async function listGroupThreads(groupId, tabId, limit = 100) {
  try {
    const client = new DoubanClient({ fetchImpl: doubanFetchVia(tabId) });
    const page = await client.listGroupTopics(groupId, { count: Math.min(limit, 100) });
    if (page.topics.length > 0) return { ok: true, threads: page.topics };
    return { ok: false, threads: [], error: "\u63A5\u53E3\u6CA1\u6709\u8FD4\u56DE\u5E16\u5B50\uFF08\u53EF\u80FD\u4E0D\u662F\u5C0F\u7EC4\u9875\u9762\uFF09" };
  } catch (err) {
    return { ok: false, threads: [], error: err instanceof Error ? err.message : String(err) };
  }
}
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  currentSenderTabId = sender.tab?.id;
  void handleMessage(msg).then(
    (res) => sendResponse(res),
    (err) => sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) })
  );
  return true;
});
var currentSenderTabId;
async function handleMessage(msg) {
  switch (msg.type) {
    case "config:get": {
      const config = await loadConfig(storage);
      return { ok: true, config, hasKey: Boolean(config.keys[endpointKey(config.providerId, config.baseUrl)]) };
    }
    case "config:set": {
      const config = await saveConfig(msg.patch, storage);
      return { ok: true, config };
    }
    case "key:set": {
      await setApiKey(msg.providerId, msg.apiKey, storage, msg.baseUrl ?? "");
      return { ok: true };
    }
    case "provider:save": {
      const config = await loadConfig(storage);
      const providerId = msg.providerId;
      const preset2 = findProvider(providerId);
      if (!preset2) return { ok: false, error: `\u672A\u77E5\u4F9B\u5E94\u5546\uFF1A${providerId}` };
      const rawUrl = providerId === "custom" ? String(msg.baseUrl ?? "") : preset2.baseUrl;
      const baseUrl = providerId === "custom" ? normalizeBaseUrl(rawUrl) : rawUrl;
      if (providerId === "custom" && !baseUrl) {
        return { ok: false, error: "\u81EA\u5B9A\u4E49\u4F9B\u5E94\u5546\u8FD8\u6CA1\u586B Base URL" };
      }
      const model = String(msg.model ?? "").trim();
      if (!model) return { ok: false, error: "\u8FD8\u6CA1\u9009\u6A21\u578B\uFF08\u586B\u5199\u6A21\u578B\u540D\u540E\u518D\u4FDD\u5B58\uFF09" };
      if (msg.apiKey !== void 0) await setApiKey(providerId, msg.apiKey, storage, baseUrl);
      let fallbackLabel = preset2.name;
      if (providerId === "custom") {
        try {
          fallbackLabel = new URL(baseUrl).host;
        } catch {
          fallbackLabel = baseUrl;
        }
      }
      const label = String(msg.label ?? "").trim() || fallbackLabel;
      const targets = upsertTarget(config.targets, {
        id: endpointKey(providerId, baseUrl),
        providerId,
        baseUrl,
        model,
        label,
        lastUsedAt: Date.now()
      });
      const patch = { targets };
      if (msg.activate !== false) {
        patch.providerId = providerId;
        patch.baseUrl = baseUrl;
        patch.model = model;
        patch.protocol = preset2.protocol;
        patch.auth = preset2.auth;
      }
      const next = await saveConfig(patch, storage);
      return { ok: true, config: next };
    }
    case "provider:activate": {
      const config = await loadConfig(storage);
      const target = config.targets.find((t) => t.id === msg.id);
      if (!target) return { ok: false, error: "\u8FD9\u6761\u4F9B\u5E94\u5546\u8BB0\u5F55\u4E0D\u5B58\u5728\u4E86\uFF0C\u5237\u65B0\u8BBE\u7F6E\u9875\u518D\u8BD5" };
      const preset2 = findProvider(target.providerId) ?? CUSTOM_PROVIDER;
      const targets = config.targets.map(
        (t) => t.id === target.id ? { ...t, lastUsedAt: Date.now() } : t
      );
      const next = await saveConfig(
        {
          providerId: target.providerId,
          baseUrl: target.baseUrl,
          model: target.model,
          protocol: preset2.protocol,
          auth: preset2.auth,
          targets
        },
        storage
      );
      return { ok: true, config: next };
    }
    case "provider:delete": {
      if (msg.id === FREE_PRESET.targetId) {
        await storage.set({ freePresetDismissed: true });
      }
      const config = await loadConfig(storage);
      if (!config.targets.some((t) => t.id === msg.id)) {
        return { ok: false, error: "\u8FD9\u6761\u4F9B\u5E94\u5546\u8BB0\u5F55\u4E0D\u5B58\u5728\u4E86" };
      }
      const patch = {
        targets: config.targets.filter((t) => t.id !== msg.id)
      };
      if (endpointKey(config.providerId, config.baseUrl) === msg.id) {
        const fallback = findProvider("deepseek") ?? CUSTOM_PROVIDER;
        patch.providerId = fallback.id;
        patch.baseUrl = fallback.baseUrl;
        patch.model = "";
        patch.protocol = fallback.protocol;
        patch.auth = fallback.auth;
      }
      const next = await saveConfig(patch, storage);
      return { ok: true, config: next };
    }
    case "models:list": {
      const config = await loadConfig(storage);
      const baseUrl = msg.baseUrl ?? (config.providerId === msg.providerId ? config.baseUrl : "");
      const preset2 = resolvePreset({ ...config, providerId: msg.providerId, baseUrl });
      const apiKey = msg.apiKey || config.keys[endpointKey(msg.providerId, baseUrl)] || config.keys[msg.providerId] || resolveApiKey(config);
      if (!await hasPermissionSafe(preset2.baseUrl)) {
        return {
          ok: false,
          error: `\u8FD8\u6CA1\u6709\u6388\u6743\u8BBF\u95EE ${originPattern(preset2.baseUrl)}\uFF1A\u5148\u5728\u8BBE\u7F6E\u91CC\u70B9\u300C\u4FDD\u5B58\u5E76\u6388\u6743\u300D`
        };
      }
      const models = await discoverModels(
        preset2,
        apiKey,
        (url, init) => fetch(url, init),
        preset2.baseUrl
      );
      return { ok: true, models: models.map((m) => m.id) };
    }
    case "connection:test": {
      const config = await loadConfig(storage);
      const baseUrl = msg.baseUrl ?? (config.providerId === msg.providerId ? config.baseUrl : "");
      const preset2 = resolvePreset({ ...config, providerId: msg.providerId, baseUrl });
      const apiKey = msg.apiKey || config.keys[endpointKey(msg.providerId, baseUrl)] || config.keys[msg.providerId] || resolveApiKey(config);
      if (!await hasPermissionSafe(preset2.baseUrl)) {
        return {
          ok: false,
          error: `\u8FD8\u6CA1\u6709\u6388\u6743\u8BBF\u95EE ${originPattern(preset2.baseUrl)}\uFF1A\u5148\u5728\u8BBE\u7F6E\u91CC\u70B9\u300C\u4FDD\u5B58\u5E76\u6388\u6743\u300D`
        };
      }
      const result = await testConnection({
        preset: preset2,
        apiKey,
        model: msg.model ?? config.model,
        baseUrl: preset2.baseUrl
      });
      return { ok: true, result };
    }
    // ── 历史 ──
    case "history:peek": {
      const entry = await history.get(msg.topicId);
      return {
        ok: true,
        exists: Boolean(entry),
        total: entry?.total ?? 0,
        analyzedAt: entry?.analyzedAt ?? 0,
        title: entry?.title ?? ""
      };
    }
    case "history:peekMany": {
      const totals = {};
      for (const topicId of msg.topicIds ?? []) {
        const entry = await history.get(topicId);
        if (entry) totals[topicId] = entry.total;
      }
      return { ok: true, totals };
    }
    case "followup:save": {
      const entry = await history.get(msg.topicId);
      if (!entry) return { ok: false, error: "\u627E\u4E0D\u5230\u8FD9\u6761\u5386\u53F2\uFF0C\u5148\u5206\u6790\u4E00\u6B21\u518D\u8FFD\u95EE" };
      const followups = appendFollowup(entry.followups, {
        q: msg.q,
        a: msg.a,
        citations: msg.citations
      });
      if (followups === (entry.followups ?? null) || followups.length === 0) {
        return { ok: false, error: "\u8FD9\u6761\u8FFD\u95EE\u5185\u5BB9\u4E3A\u7A7A\uFF0C\u6CA1\u6709\u4FDD\u5B58" };
      }
      const next = { ...entry, followups };
      await history.put(next);
      return { ok: true, followups };
    }
    case "history:update": {
      const entry = await history.get(msg.topicId);
      if (!entry) return { ok: false, error: "\u627E\u4E0D\u5230\u8FD9\u6761\u5386\u53F2" };
      const result = applyHistoryEdit(entry, msg.patch);
      if (!result.ok) return { ok: false, error: result.error };
      if (result.changed) {
        editUndo.set(msg.topicId, { entry, at: Date.now() });
        await history.put(result.entry);
        void appendLog(logDeps, {
          level: "info",
          step: "history-edit",
          topicId: msg.topicId,
          detail: `\u624B\u52A8\u7F16\u8F91\uFF1A\u7ED3\u8BBA/\u5907\u6CE8/\u9690\u85CF\u8BDD\u9898\uFF08${entry.result.topics.length} \u2192 ${result.entry.result.topics.length} \u4E2A\u8BDD\u9898\uFF09`
        });
      }
      return { ok: true, entry: result.entry, changed: result.changed };
    }
    case "history:undoEdit": {
      const snap = editUndo.get(msg.topicId);
      if (!snap || Date.now() - snap.at > 12e4) {
        editUndo.delete(msg.topicId);
        return { ok: false, error: "\u6CA1\u6709\u53EF\u64A4\u9500\u7684\u7F16\u8F91\uFF08\u8D85\u8FC7 120 \u79D2\u6216\u540E\u53F0\u5DF2\u91CD\u542F\uFF09" };
      }
      await history.put(snap.entry);
      editUndo.delete(msg.topicId);
      return { ok: true, entry: snap.entry };
    }
    case "history:get": {
      const entry = await history.get(msg.topicId);
      return { ok: true, entry };
    }
    case "history:import": {
      return importEntries(msg.entries ?? []);
    }
    case "history:list": {
      if (cachedHistoryRows === null) {
        const list = await history.list(200);
        cachedHistoryRows = list.map(toHistorySummaryRow);
      }
      return { ok: true, entries: cachedHistoryRows };
    }
    case "history:remove": {
      const entry = await history.get(msg.topicId);
      await history.remove(msg.topicId);
      return { ok: true, entry };
    }
    case "history:clear": {
      await history.clear();
      return { ok: true };
    }
    case "history:export": {
      const list = await history.list(1e4);
      const entries = msg.topicIds?.length ? list.filter((e) => msg.topicIds?.includes(e.topicId)) : list;
      return { ok: true, entries };
    }
    case "history:exportHtml": {
      const list = await history.list(1e4);
      const entries = msg.topicIds?.length ? list.filter((e) => msg.topicIds?.includes(e.topicId)) : list;
      return { ok: true, html: buildHistoryHtml(entries), count: entries.length };
    }
    case "history:parseHtml": {
      const entries = parseHistoryHtml(msg.text);
      return { ok: true, entries };
    }
    case "history:count": {
      if (cachedHistoryRows !== null && cachedHistoryRows.length < 200) {
        return { ok: true, count: cachedHistoryRows.length };
      }
      return { ok: true, count: await history.count() };
    }
    case "history:stats": {
      const entries = await history.list(1e4);
      const lastExport = (await storage.get(["lastExportTime"]))["lastExportTime"];
      return {
        ok: true,
        count: entries.length,
        floors: entries.reduce((sum, e) => sum + e.total, 0),
        groups: new Set(entries.map((e) => e.groupId).filter(Boolean)).size,
        lastExportTime: typeof lastExport === "number" ? lastExport : 0
      };
    }
    // ── 任务 ──
    case "task:start": {
      return startTask({
        topicId: msg.topicId,
        url: msg.url,
        title: msg.title,
        tabId: currentSenderTabId,
        settings: msg.settings
      });
    }
    case "task:state": {
      const snap = tasks.findForTopic(msg.topicId);
      return { ok: true, task: snap ? stripPayload(snap) : null };
    }
    case "task:list": {
      return { ok: true, tasks: tasks.list().map(stripPayload) };
    }
    case "task:pause": {
      const snap = await tasks.pause(msg.id);
      return { ok: Boolean(snap), task: snap };
    }
    case "task:resume": {
      const snap = await tasks.resume(msg.id);
      if (snap && pendingRuns.has(msg.id)) {
        await tasks.update(msg.id, { state: "queued", message: "\u6392\u961F\u4E2D\uFF0C\u9A6C\u4E0A\u5F00\u59CB\u2026" });
        drainQueue();
      }
      return { ok: Boolean(snap), task: snap };
    }
    case "task:cancel": {
      pendingRuns.delete(msg.id);
      const snap = await tasks.cancel(msg.id);
      drainQueue();
      return { ok: Boolean(snap), task: snap };
    }
    case "task:clearFinished": {
      await tasks.clearFinished();
      return { ok: true };
    }
    // ── 批量 ──
    case "batch:threads": {
      batchTabId = currentSenderTabId;
      const res = await listGroupThreads(msg.groupId, currentSenderTabId, msg.limit ?? 100);
      return { ok: res.ok, threads: res.threads, error: res.error };
    }
    case "batch:plan": {
      const totals = await historyTotals(msg.threads.map((t) => t.topicId));
      const plan = planBatch(msg.threads, totals);
      return {
        ok: true,
        fresh: plan.fresh.length,
        changed: plan.changed.length,
        unchanged: plan.unchanged.length,
        items: [...plan.fresh, ...plan.changed, ...plan.unchanged]
      };
    }
    case "batch:start": {
      batchTabId = currentSenderTabId;
      return startBatch(msg.groupId, msg.groupName, msg.threads);
    }
    case "batch:state": {
      return { ok: true, batch: batch.snapshot() };
    }
    case "batch:pause": {
      return { ok: true, batch: batch.pause() };
    }
    case "batch:resume": {
      return { ok: true, batch: batch.resume() };
    }
    case "batch:stop": {
      return { ok: true, batch: batch.stop() };
    }
    case "batch:retryFailed": {
      const snap = await batch.retryFailed();
      return { ok: Boolean(snap), batch: snap };
    }
    // ── 日志 ──
    case "logs:list": {
      const logs = await readLogs(logDeps, msg.limit ?? 300);
      return { ok: true, logs: filterLogs(logs, msg.query ?? "", { level: msg.level ?? "all" }) };
    }
    case "logs:clear": {
      const removed = await clearLogs(logDeps);
      return { ok: true, removed };
    }
    // ── 备份 ──
    case "options:open": {
      const hash = typeof msg.hash === "string" && /^[a-z-]+$/.test(msg.hash) ? msg.hash : "";
      const url = chrome.runtime.getURL(`options.html${hash ? `#${hash}` : ""}`);
      await chrome.tabs.create({ url });
      return { ok: true };
    }
    case "backup:now": {
      const res = await maybeAutoBackup({
        history,
        storage,
        download: (opts) => chrome.downloads.download(opts),
        force: true
      });
      return { ...res, ok: res.ok };
    }
    case "topic:group": {
      const group = await lookupGroup(msg.topicId, currentSenderTabId);
      return { ok: true, ...group };
    }
    case "digest:group": {
      const all = await history.list(500);
      const entries = all.filter((e) => e.groupId === msg.groupId);
      const groupName = msg.groupName || entries[0]?.groupName || msg.groupId;
      let groupTotal = 0;
      try {
        const listed = await listGroupThreads(msg.groupId, currentSenderTabId, 100);
        if (listed.ok) groupTotal = listed.threads.length;
      } catch {
        groupTotal = 0;
      }
      const digest = buildGroupDigest(
        groupName,
        entries.map((e) => ({
          topicId: e.topicId,
          title: e.title,
          url: e.url,
          analyzedAt: e.analyzedAt,
          total: e.total,
          likes: e.stats?.likesSum ?? 0,
          result: {
            headline: e.result.headline,
            topics: e.result.topics,
            caveats: e.result.caveats,
            opinionClusters: e.result.opinionClusters
          }
        })),
        { days: msg.days, limit: msg.limit, groupTotal }
      );
      void appendLog(logDeps, {
        level: "info",
        step: "digest",
        detail: `${groupName}\uFF1A${digest.posts} \u5E16 / ${digest.floors} \u5C42\uFF08\u4E0D\u8C03\u7528\u6A21\u578B\uFF09`
      });
      return { ok: true, groupName, ...digest };
    }
    case "lexicon:list": {
      await lexiconPrune;
      const list = await lexiconStore.list();
      return {
        ok: true,
        groups: list.map((l) => ({
          groupId: l.groupId,
          groupName: l.groupName,
          confirmed: l.entries.filter((e) => e.status === "confirmed" && !e.archived).length,
          suggested: l.entries.filter((e) => e.status === "suggested" && !e.archived).length,
          pending: Object.keys(l.pending).length,
          updatedAt: l.updatedAt
        })).filter((g) => g.confirmed + g.suggested + g.pending > 0),
        seedTotal: SEED_ENTRIES.length
      };
    }
    case "lexicon:get": {
      const existing = await lexiconStore.get(msg.groupId);
      const config = await loadConfig(storage);
      const resolvedName = msg.groupName || existing?.groupName || "";
      const preset2 = seedPresetForGroup(config, msg.groupId, resolvedName);
      let lexicon = existing ?? emptyLexicon(msg.groupId, resolvedName);
      let seededNow = false;
      if (preset2 && !lexicon.seededAt) {
        const seeded = applySeed(lexicon, preset2.entries);
        lexicon = {
          ...seeded.lexicon,
          groupName: resolvedName || lexicon.groupName,
          seededAt: Date.now(),
          seededPreset: preset2.id
        };
        await lexiconStore.save(lexicon);
        seededNow = true;
      } else if (existing && msg.groupName && existing.groupName !== msg.groupName) {
        lexicon = { ...existing, groupName: msg.groupName };
        await lexiconStore.save(lexicon);
      }
      return {
        ok: true,
        lexicon,
        seededNow,
        seedPreset: preset2 ? { id: preset2.id, name: preset2.name, count: preset2.entries.length } : null
      };
    }
    case "lexicon:add":
    case "lexicon:confirm":
    case "lexicon:delete":
    case "lexicon:archive":
    case "lexicon:setAliases":
    case "lexicon:rename":
    case "lexicon:merge":
    case "lexicon:importText":
    case "lexicon:exportText": {
      const current = await lexiconStore.get(msg.groupId) ?? {
        groupId: msg.groupId,
        groupName: "",
        entries: [],
        pending: {},
        updatedAt: Date.now()
      };
      if (msg.type === "lexicon:exportText") {
        return { ok: true, text: exportText(current) };
      }
      const snapReason = (() => {
        switch (msg.type) {
          case "lexicon:add":
            return `\u65B0\u589E\u300C${msg.canonical}\u300D\u524D`;
          case "lexicon:confirm":
            return `\u786E\u8BA4\u300C${msg.canonical}\u300D\u524D`;
          case "lexicon:delete":
            return `\u5220\u9664\u300C${msg.canonical}\u300D\u524D`;
          case "lexicon:archive":
            return `${msg.archived ? "\u5F52\u6863" : "\u6062\u590D"}\u300C${msg.canonical}\u300D\u524D`;
          case "lexicon:setAliases":
            return `\u4FEE\u6539\u300C${msg.canonical}\u300D\u53EB\u6CD5\u524D`;
          case "lexicon:rename":
            return `\u6539\u540D\u300C${msg.from}\u300D\u524D`;
          case "lexicon:merge":
            return `\u5408\u5E76\u300C${msg.merge}\u300D\u2192\u300C${msg.keep}\u300D\u524D`;
          case "lexicon:importText":
            return "\u6279\u91CF\u5BFC\u5165\u8BCD\u5178\u524D";
        }
      })();
      await snapshotStore.push(msg.groupId, current, snapReason);
      let next = current;
      switch (msg.type) {
        case "lexicon:add":
          next = addManualEntry(
            { ...current, groupName: msg.groupName || current.groupName },
            msg.canonical,
            msg.aliases
          );
          break;
        case "lexicon:confirm":
          next = confirmEntry(current, msg.canonical);
          break;
        case "lexicon:delete":
          next = deleteEntry(current, msg.canonical);
          break;
        case "lexicon:archive":
          next = archiveEntry(current, msg.canonical, msg.archived);
          break;
        case "lexicon:setAliases":
          next = setAliases(current, msg.canonical, msg.aliases);
          break;
        case "lexicon:rename":
          next = renameCanonical(current, msg.from, msg.to);
          break;
        case "lexicon:merge":
          next = mergeEntries(current, msg.keep, msg.merge);
          break;
        case "lexicon:importText": {
          const result = importText(
            { ...current, groupName: msg.groupName || current.groupName },
            msg.text
          );
          next = result.lexicon;
          await lexiconStore.save(next);
          return { ok: true, lexicon: next, added: result.added };
        }
      }
      next = prunePending(next);
      await lexiconStore.save(next);
      return { ok: true, lexicon: next };
    }
    case "lexicon:applySeed": {
      const config = await loadConfig(storage);
      const preset2 = findSeedPreset(config, msg.presetId) ?? seedPresetForGroup(config, msg.groupId, msg.groupName) ?? findSeedPreset(config, BUILTIN_SEED_PRESET_ID);
      if (!preset2) return { ok: false, error: "\u627E\u4E0D\u5230\u8981\u8F7D\u5165\u7684\u9884\u8BBE" };
      const current = await lexiconStore.get(msg.groupId) ?? {
        groupId: msg.groupId,
        groupName: msg.groupName,
        entries: [],
        pending: {},
        updatedAt: Date.now()
      };
      await snapshotStore.push(msg.groupId, current, `\u8F7D\u5165\u300C${preset2.name}\u300D\u524D`);
      const result = applySeed(current, preset2.entries);
      const lexicon = {
        ...result.lexicon,
        groupName: msg.groupName || result.lexicon.groupName,
        seededAt: Date.now(),
        seededPreset: preset2.id
      };
      await lexiconStore.save(lexicon);
      return { ok: true, lexicon, added: result.added, skipped: result.skipped };
    }
    case "lexicon:copyFromGroup": {
      const source = await lexiconStore.get(msg.sourceGroupId);
      if (!source || source.entries.filter((e) => !e.archived).length === 0) {
        return { ok: false, error: "\u6765\u6E90\u5C0F\u7EC4\u7684\u8BCD\u5178\u662F\u7A7A\u7684" };
      }
      const current = await lexiconStore.get(msg.targetGroupId) ?? {
        groupId: msg.targetGroupId,
        groupName: msg.targetGroupName ?? "",
        entries: [],
        pending: {},
        updatedAt: Date.now()
      };
      const mode = msg.mode === "replace" ? "replace" : "merge";
      await snapshotStore.push(
        msg.targetGroupId,
        current,
        `${mode === "replace" ? "\u8986\u76D6" : "\u5408\u5E76"}\u590D\u5236\u81EA\u300C${source.groupName || source.groupId}\u300D\u524D`
      );
      const result = copyLexiconEntries(
        { ...current, groupName: msg.targetGroupName || current.groupName },
        source,
        mode
      );
      await lexiconStore.save(result.lexicon);
      return { ok: true, lexicon: result.lexicon, added: result.added, skipped: result.skipped };
    }
    case "lexicon:snapshots": {
      const list = await snapshotStore.list(msg.groupId);
      return {
        ok: true,
        snapshots: list.map(({ id, at, reason, count }) => ({ id, at, reason, count }))
      };
    }
    case "lexicon:rollback": {
      const snap = await snapshotStore.get(msg.groupId, msg.snapshotId);
      if (!snap) return { ok: false, error: "\u6CA1\u6709\u53EF\u56DE\u6EDA\u7684\u5386\u53F2\u5FEB\u7167" };
      const current = await lexiconStore.get(msg.groupId) ?? emptyLexicon(msg.groupId, "");
      await snapshotStore.push(msg.groupId, current, `\u56DE\u6EDA\u5230\u300C${snap.reason}\u300D\u524D`);
      const restored = {
        ...current,
        entries: snap.entries.map((e) => ({ ...e, aliases: [...e.aliases] })),
        seededAt: current.seededAt ?? Date.now(),
        updatedAt: Date.now()
      };
      await lexiconStore.save(restored);
      return { ok: true, lexicon: restored, restoredFrom: { id: snap.id, reason: snap.reason, count: snap.count } };
    }
    case "lexicon:propose": {
      const candidates = (Array.isArray(msg.candidates) ? msg.candidates : []).filter(
        (c) => c && typeof c.term === "string" && c.term.trim()
      );
      if (candidates.length === 0) return { ok: true, groups: [] };
      try {
        const config = await loadConfig(storage);
        const preset2 = resolvePreset(config);
        if (!await hasPermissionSafe(preset2.baseUrl)) {
          return {
            ok: false,
            error: `\u8FD8\u6CA1\u6709\u6388\u6743\u8BBF\u95EE ${originPattern(preset2.baseUrl)}\uFF1A\u5148\u5728\u8BBE\u7F6E\u91CC\u70B9\u300C\u4FDD\u5B58\u5E76\u6388\u6743\u300D`
          };
        }
        const apiKey = resolveApiKey(config);
        const model = assertModel(config);
        const chat = makeChatFn(
          preset2,
          apiKey,
          model,
          void 0,
          void 0,
          Math.max(30, config.analysis.llmTimeoutSec || 240) * 1e3
        );
        const prompt = buildAliasPrompt(candidates, `\u5C0F\u7EC4\uFF1A${msg.groupName || msg.groupId}`);
        const raw = await chat({
          messages: [
            { role: "system", content: prompt.system },
            { role: "user", content: prompt.user }
          ],
          temperature: 0.1,
          maxTokens: 1200,
          label: "\u8BCD\u5178\u8349\u7A3F-\u5F52\u5E76",
          thinking: "off",
          jsonMode: true
        });
        const parsed = parseAliasTable(
          extractJson(raw.text),
          new Set(candidates.map((c) => c.term))
        );
        void appendLog(logDeps, {
          level: "info",
          step: "lexicon-propose",
          detail: `\u5019\u9009 ${candidates.length} \u4E2A \u2192 \u5EFA\u8BAE ${parsed?.groups.length ?? 0} \u7EC4`
        });
        return { ok: true, groups: parsed?.groups ?? [], model };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) };
      }
    }
    case "preset:createFromGroup": {
      const config = await loadConfig(storage);
      const lexicon = await lexiconStore.get(msg.groupId);
      const entries = presetEntriesFromLexicon(lexicon);
      if (entries.length === 0) {
        return { ok: false, error: "\u672C\u7EC4\u8BCD\u8868\u8FD8\u6CA1\u6709\u5DF2\u786E\u8BA4\u7684\u6761\u76EE" };
      }
      const name = String(msg.name ?? "").trim() || `${msg.groupName || "\u672C\u7EC4"}\u9884\u8BBE`;
      const groupName = lexicon?.groupName || msg.groupName || "";
      const preset2 = {
        id: `preset-${Date.now().toString(36)}`,
        name,
        entries,
        sourceGroupId: msg.groupId,
        ...groupName ? { sourceGroupName: groupName } : {}
      };
      const bindings = msg.bind === false ? config.groupSeedBindings : { ...config.groupSeedBindings, [msg.groupId]: preset2.id };
      const next = await saveConfig(
        { seedPresets: [...config.seedPresets, preset2], groupSeedBindings: bindings },
        storage
      );
      void appendLog(logDeps, {
        level: "info",
        step: "preset-create",
        detail: `${msg.groupName || msg.groupId} \u2192 \u300C${name}\u300D\uFF08${entries.length} \u6761${msg.bind === false ? "" : "\uFF0C\u5DF2\u7ED1\u5B9A\u672C\u7EC4"}\uFF09`
      });
      return { ok: true, preset: preset2, config: next };
    }
    case "preset:updateFromGroup": {
      const config = await loadConfig(storage);
      const preset2 = config.seedPresets.find((p) => p.id === msg.presetId);
      if (!preset2) {
        return { ok: false, error: "\u627E\u4E0D\u5230\u8FD9\u5957\u9884\u8BBE\uFF1B\u5185\u7F6E\u9884\u8BBE\u4E0D\u80FD\u6539\uFF0C\u9700\u8981\u5148\u300C\u5B58\u4E3A\u9884\u8BBE\u300D" };
      }
      const groupId = String(msg.groupId || preset2.sourceGroupId || "").trim();
      if (!groupId) {
        return { ok: false, error: "\u8FD9\u5957\u9884\u8BBE\u8FD8\u6CA1\u6709\u6765\u6E90\u7EC4\uFF0C\u5148\u5728\u8BBE\u7F6E\u9875\u9009\u4E00\u4E2A\u7EC4" };
      }
      const lexicon = await lexiconStore.get(groupId);
      const entries = presetEntriesFromLexicon(lexicon);
      const groupName = lexicon?.groupName || preset2.sourceGroupName || groupId;
      if (entries.length === 0) {
        return { ok: false, error: `\u300C${groupName}\u300D\u7684\u8BCD\u8868\u8FD8\u6CA1\u6709\u5DF2\u786E\u8BA4\u7684\u6761\u76EE` };
      }
      const updated = {
        ...preset2,
        entries,
        sourceGroupId: groupId,
        sourceGroupName: groupName
      };
      const next = await saveConfig(
        { seedPresets: config.seedPresets.map((p) => p.id === preset2.id ? updated : p) },
        storage
      );
      void appendLog(logDeps, {
        level: "info",
        step: "preset-update",
        detail: `\u300C${preset2.name}\u300D\u2190 ${groupName}\uFF08${entries.length} \u6761\uFF09`
      });
      return { ok: true, preset: updated, config: next, count: entries.length, groupName };
    }
    case "lexicon:forget": {
      const existing = await lexiconStore.get(msg.groupId);
      if (existing) {
        await snapshotStore.push(msg.groupId, existing, "\u6E05\u7A7A\u672C\u7EC4\u8BCD\u5178\u524D");
      }
      if (existing && isYinzongGroupName(existing.groupName)) {
        await lexiconStore.save({
          ...existing,
          entries: [],
          pending: {},
          seededAt: existing.seededAt ?? Date.now(),
          seededPreset: void 0,
          updatedAt: Date.now()
        });
      } else {
        await lexiconStore.remove(msg.groupId);
      }
      const config = await loadConfig(storage);
      if (config.groupSeedBindings[msg.groupId]) {
        const bindings = { ...config.groupSeedBindings };
        delete bindings[msg.groupId];
        await saveConfig({ groupSeedBindings: bindings }, storage);
      }
      return { ok: true };
    }
    case "lexicon:extract": {
      const current = await lexiconStore.get(msg.groupId) ?? {
        groupId: msg.groupId,
        groupName: msg.groupName,
        entries: [],
        pending: {},
        updatedAt: Date.now()
      };
      const entries = await history.list(500);
      const terms = [];
      for (const e of entries) {
        if (e.groupId !== msg.groupId) continue;
        for (const c of e.candidateTerms ?? []) {
          terms.push({ term: c.term, count: c.count, topicId: e.topicId });
        }
      }
      const next = trimPending(
        accumulateEvidence(
          { ...current, groupName: msg.groupName || current.groupName },
          terms
        )
      );
      await lexiconStore.save(next);
      return {
        ok: true,
        lexicon: next,
        promoted: promotedTerms(next).map((p) => p.term),
        scanned: entries.filter((e) => e.groupId === msg.groupId).length
      };
    }
    case "providers:info": {
      const config = await loadConfig(storage);
      const preset2 = findProvider(config.providerId);
      return {
        ok: true,
        providerId: config.providerId,
        providerName: findTarget(config, config.providerId, config.baseUrl)?.label || (config.providerId === CUSTOM_PROVIDER.id ? resolveProviderLabel(config, CUSTOM_PROVIDER) : preset2?.name ?? config.providerId),
        baseUrl: config.baseUrl,
        model: config.model,
        targets: config.targets.length,
        hasKey: Boolean(config.keys[endpointKey(config.providerId, config.baseUrl)]),
        permission: await hasPermissionSafe(config.baseUrl),
        originPattern: config.baseUrl ? originPattern(config.baseUrl) : ""
      };
    }
    default:
      return { ok: false, error: "\u672A\u77E5\u6D88\u606F\u7C7B\u578B" };
  }
}
async function historyTotals(topicIds) {
  const totals = /* @__PURE__ */ new Map();
  for (const topicId of topicIds) {
    const entry = await history.get(topicId);
    if (entry) totals.set(topicId, entry.total);
  }
  return totals;
}
async function importEntries(entries) {
  let imported = 0;
  for (const entry of entries ?? []) {
    if (!entry || typeof entry !== "object" || !entry.topicId) continue;
    const exists = await history.get(String(entry.topicId));
    if (exists) continue;
    await history.put({ ...entry, schemaVersion: 2 });
    imported += 1;
  }
  return { ok: true, imported };
}
async function startBatch(groupId, groupName, threads) {
  if (batch.snapshot()?.phase === "running") {
    return { ok: false, error: "\u5DF2\u7ECF\u6709\u4E00\u6279\u5728\u8DD1\u4E86\uFF0C\u5148\u6682\u505C\u6216\u505C\u6B62\u5B83" };
  }
  const totals = await historyTotals(threads.map((t) => t.topicId));
  const plan = planBatch(threads, totals);
  const items = [
    ...plan.fresh,
    ...plan.changed,
    ...plan.unchanged.map((i) => ({
      ...i,
      state: "skipped",
      error: "\u56DE\u590D\u6570\u6CA1\u53D8\uFF0C\u5DF2\u8DF3\u8FC7"
    })),
    ...plan.empty.map((i) => ({
      ...i,
      state: "skipped",
      error: "0 \u56DE\u590D\uFF08\u53EF\u80FD\u5DF2\u88AB\u7AD9\u65B9\u5173\u95ED\uFF09\uFF0C\u5DF2\u8DF3\u8FC7"
    }))
  ];
  if (!items.some((i) => i.state === "pending")) {
    return { ok: false, error: "\u8FD9\u4E9B\u5E16\u5B50\u90FD\u6CA1\u6709\u65B0\u56DE\u590D\uFF0C\u6CA1\u4EC0\u4E48\u53EF\u5206\u6790\u7684" };
  }
  void appendLog(logDeps, {
    level: "info",
    step: "batch-start",
    detail: `${groupName || groupId}\uFF1A\u5F85\u8DD1 ${items.filter((i) => i.state === "pending").length} / \u5171 ${items.length}`
  });
  batchConfig = await loadConfig(storage);
  const snap = await batch.start({ groupId, groupName, items });
  return { ok: true, batch: snap };
}
async function prunePhantomSeedLexicons() {
  try {
    const marker = await storage.get(["lexiconPruneV1"]);
    if (marker["lexiconPruneV1"]) return;
    const [list, entries] = await Promise.all([lexiconStore.list(), history.list(1e4)]);
    const usedGroups = new Set(entries.map((e) => e.groupId).filter(Boolean));
    const removable = list.filter(
      (l) => !usedGroups.has(l.groupId) && isUnusedSeedDictionary(l, SEED_ENTRIES)
    );
    for (const l of removable) await lexiconStore.remove(l.groupId);
    await storage.set({ lexiconPruneV1: { at: Date.now(), removed: removable.length } });
    const removedIds = new Set(removable.map((l) => l.groupId));
    const historyCount = /* @__PURE__ */ new Map();
    for (const e of entries) {
      if (e.groupId) historyCount.set(e.groupId, (historyCount.get(e.groupId) ?? 0) + 1);
    }
    const config = await loadConfig(storage);
    if (Object.keys(config.groupSeedBindings).length === 0) {
      const keptSeeded = list.filter((l) => !removedIds.has(l.groupId) && l.seededAt).sort((a, b) => (historyCount.get(b.groupId) ?? 0) - (historyCount.get(a.groupId) ?? 0));
      const main = keptSeeded[0];
      if (main && (historyCount.get(main.groupId) ?? 0) > 0) {
        await saveConfig(
          { groupSeedBindings: { [main.groupId]: BUILTIN_SEED_PRESET_ID } },
          storage
        );
      }
    }
    if (removable.length > 0) {
      await appendLog(logDeps, {
        level: "info",
        step: "lexicon-prune",
        detail: `\u6E05\u7406 ${removable.length} \u4E2A\u53EA\u6709\u5185\u7F6E\u9884\u8BBE\u3001\u4ECE\u672A\u5206\u6790\u8FC7\u7684\u8BCD\u8868\uFF1A${removable.map((l) => l.groupName || l.groupId).join("\u3001")}`
      });
    }
  } catch {
  }
}
async function hasPermissionSafe(baseUrl) {
  try {
    if (!baseUrl) return false;
    return await chrome.permissions.contains({ origins: [originPattern(baseUrl)] });
  } catch {
    return false;
  }
}
chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "trigger-analysis") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url || !/douban\.com\/group\/topic\/\d+/.test(tab.url)) {
    return;
  }
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "trigger-analysis" });
  } catch {
  }
});
batch.subscribe((snap) => {
  if (snap.phase === "done" || snap.phase === "stopped") batchConfig = null;
  if (snap.phase !== "done" && snap.phase !== "stopped") return;
  if (snap.finishedAt && Date.now() - snap.finishedAt > 2e3) return;
  try {
    void chrome.notifications.create({
      type: "basic",
      iconUrl: "icons/icon128.png",
      title: "\u8C46\u74E3AI\u5206\u6790\u52A9\u624B",
      message: snap.phase === "done" ? `\u6279\u91CF\u5206\u6790\u5B8C\u6210\uFF1A\u6210\u529F ${snap.doneCount} \xB7 \u5931\u8D25 ${snap.failedCount} \xB7 \u8DF3\u8FC7 ${snap.skippedCount}` : `\u6279\u91CF\u5206\u6790\u5DF2\u505C\u6B62\uFF1A\u5DF2\u5B8C\u6210 ${snap.doneCount}`
    });
  } catch {
  }
});
var lexiconPrune = prunePhantomSeedLexicons();
export {
  analyzeTopic,
  batch,
  startTask,
  tasks
};
