/**
 * 完整分组脚本（MetaCubeX 远程 MRS + 白名单直连 + 默认代理）
 *
 * 规则说明：
 *   - 保留原有节点清洗和地区分组。
 *   - 公共分类结合 Mihomo 内置 Geo 数据与 MetaCubeX 远程 MRS 使用，远程集合每天更新一次。
 *   - 国内及已知适合大陆直连的域名优先。
 *   - AI、流媒体和 GFW 保留专项代理优先级，其余流量再判断国内 IP。
 *   - 国内 IP 规则允许解析未匹配域名，补充识别国内 CDN，其余流量默认代理。
 *   - 无外部节点时，AI、流媒体和最终兜底降级直连。
 *   - 白名单不做逐站连通性探测，未收录且使用海外 IP 的可直连网站仍可能走代理。
 */

function main(config) {
  // =======================================================
  // 👉 用户配置区域
  // =======================================================
  const Cfg = {
    blockKeywords: ["专线X5倍率", "到期", "剩余流量", "重置", "官网", "如果是", "套餐"],

    regions: [
      { name: "香港", emoji: "🇭🇰", py: "X", pattern: "港|HK|Hong Kong|HongKong|hongkong" },
      { name: "日本", emoji: "🇯🇵", py: "R", pattern: "日本|川日|东京|大阪|泉日|埼玉|沪日|深日|JP|Japan" },
      { name: "美国", emoji: "🇺🇲", py: "M", pattern: "美|波特兰|达拉斯|俄勒冈|凤凰城|费利蒙|硅谷|拉斯维加斯|洛杉矶|圣何塞|圣克拉拉|西雅图|芝加哥|US|United States" },
      { name: "台湾", emoji: "🇨🇳", py: "T", pattern: "台|新北|彰化|TW|Taiwan" },
      { name: "狮城", emoji: "🇸🇬", py: "S", pattern: "新加坡|坡|狮城|SG|Singapore" },
      { name: "韩国", emoji: "🇰🇷", py: "H", pattern: "KR|Korea|KOR|首尔|韩|韓" }
    ],

    autoTest: {
      url: "https://www.gstatic.com/generate_204",
      interval: 300,
      tolerance: 100
    },

    // MetaCubeX 远程规则：file 是仓库 geo 目录下的相对路径，不含扩展名。
    // 域名与 IP 集合分别声明 behavior，避免 MRS 加载类型不匹配。
    remoteRuleSets: [
      { name: "Private-Domain", file: "geosite/private", behavior: "domain" },
      { name: "Private-IP", file: "geoip/private", behavior: "ipcidr" },

      // 国内域名，以及维护者收录的适合大陆直连的服务域名。
      { name: "China-Site", file: "geosite/geolocation-cn", behavior: "domain" },
      { name: "Apple-CN", file: "geosite/apple-cn", behavior: "domain" },
      { name: "Apple-Tagged-CN", file: "geosite/apple@cn", behavior: "domain" },
      { name: "Microsoft-CN", file: "geosite/microsoft@cn", behavior: "domain" },
      { name: "Games-CN", file: "geosite/category-games@cn", behavior: "domain" },
      { name: "Nvidia-CN", file: "geosite/nvidia@cn", behavior: "domain" },

      // 已知需代理域名先于国内 IP 判断，减少异常 DNS 结果导致错误直连的机会。
      { name: "GFW", file: "geosite/gfw", behavior: "domain" },

      // AI 与流媒体规则同样使用统一的远程集合注册方式。
      { name: "AI-Overseas", file: "geosite/category-ai-!cn", behavior: "domain" },
      { name: "Streaming", file: "geosite/category-entertainment", behavior: "domain" }
    ]
  };

  // =======================================================
  // ⛔️ 核心逻辑区域
  // =======================================================
  if (!config.proxies) config.proxies = [];
  if (!config.rules) config.rules = [];

  // --- 1. 节点清洗 ---
  config.proxies = config.proxies.filter(p =>
    !Cfg.blockKeywords.some(k => p.name.includes(k))
  );

  // --- 2. 汇总节点名称 ---
  const allProxyNames = [...new Set(
    config.proxies
      .map(p => p.name)
  )];

  const hasExternalProxies = allProxyNames.length > 0;

  // --- 2.5 国家分组按拼音首字母排序 ---
  Cfg.regions.sort((a, b) => a.py.localeCompare(b.py));

  // --- 3. 计算各地区匹配节点 ---
  const regionPairs = [];
  const regionGroups = [];
  const matchedNodeNames = new Set();

  if (hasExternalProxies) {
    Cfg.regions.forEach(region => {
      const re = new RegExp(region.pattern, "i");
      const matched = allProxyNames.filter(n => re.test(n));
      if (matched.length === 0) return;

      matched.forEach(n => matchedNodeNames.add(n));

      const autoName = `${region.emoji} ${region.name}自动`;
      const manualName = `${region.emoji} ${region.name}手动`;

      regionPairs.push(autoName, manualName);

      regionGroups.push({
        name: autoName,
        type: "url-test",
        url: Cfg.autoTest.url,
        interval: Cfg.autoTest.interval,
        tolerance: Cfg.autoTest.tolerance,
        proxies: matched
      });

      regionGroups.push({
        name: manualName,
        type: "select",
        proxies: matched
      });
    });

    const otherProxies = allProxyNames.filter(n => !matchedNodeNames.has(n));
    if (otherProxies.length > 0) {
      regionPairs.push("🌍 其他地区");
      regionGroups.push({
        name: "🌍 其他地区",
        type: "select",
        proxies: otherProxies
      });
    }
  }

  // --- 4. 构建主分组 ---
  const mainGroups = [];

  if (hasExternalProxies) {
    mainGroups.push({
      name: "🚀 节点选择",
      type: "select",
      proxies: ["♻️ 自动选择", "🚀 手动切换", ...regionPairs, "DIRECT"]
    });

    mainGroups.push({
      name: "🚀 手动切换",
      type: "select",
      proxies: allProxyNames
    });

    mainGroups.push({
      name: "♻️ 自动选择",
      type: "url-test",
      url: Cfg.autoTest.url,
      interval: Cfg.autoTest.interval,
      tolerance: Cfg.autoTest.tolerance,
      proxies: allProxyNames
    });

    mainGroups.push({
      name: "💬 AI",
      type: "select",
      proxies: ["🚀 节点选择", "♻️ 自动选择", "🚀 手动切换", ...regionPairs, "DIRECT"]
    });

    mainGroups.push({
      name: "📺 流媒体",
      type: "select",
      proxies: ["🚀 节点选择", "♻️ 自动选择", "🚀 手动切换", ...regionPairs, "DIRECT"]
    });

    mainGroups.push({
      name: "🎯 全球直连",
      type: "select",
      proxies: ["DIRECT", "🚀 节点选择", "♻️ 自动选择"]
    });
  } else {
    mainGroups.push({ name: "💬 AI", type: "select", proxies: ["DIRECT"] });
    mainGroups.push({ name: "📺 流媒体", type: "select", proxies: ["DIRECT"] });
    mainGroups.push({ name: "🎯 全球直连", type: "select", proxies: ["DIRECT"] });
  }

  // --- 5. 重建 proxy-groups ---
  config["proxy-groups"] = [
    ...mainGroups,
    ...regionGroups
  ];

  // --- 5.5 注册 rule-providers（保留已有，注册 AI、Streaming 与公共分类集合）---
  // 远程规则统一通过现有节点下载；无外部节点时使用 DIRECT。
  // 显式指定下载策略，避免规则尚未加载时下载自身依赖域名匹配。
  config["rule-providers"] = {
    ...(config["rule-providers"] || {}),
  };

  // path 仅是本地缓存文件名，不代表规则来源；统一使用集合名称，不添加来源前缀。
  // 根据配置注册远程 MRS，缓存文件名使用集合名称，避免域名/IP 同名覆盖。
  Cfg.remoteRuleSets.forEach(ruleSet => {
    config["rule-providers"][ruleSet.name] = {
      type: "http",
      behavior: ruleSet.behavior,
      format: "mrs",
      url: `https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/${ruleSet.file}.mrs`,
      path: `./ruleset/${ruleSet.name}.mrs`,
      interval: 86400,

      // 更新规则时使用现有节点，减少 GitHub Raw 直连失败造成的加载问题。
      proxy: hasExternalProxies ? "🚀 节点选择" : "DIRECT"
    };
  });

  // --- 6. 规则覆写 ---

  // 私有域名、私有 IP 直连。
  // 私有 IP 保留 no-resolve，避免在规则链前端主动触发域名解析。
  const privateDirectRules = [
    "RULE-SET,Private-Domain,DIRECT",
    "RULE-SET,Private-IP,DIRECT,no-resolve"
  ];

  // 国内及已知适合大陆直连的域名优先。
  // 放在 AI、流媒体之前，发生重叠时优先直连。
  const domainDirectRules = [
    "GEOSITE,cn,DIRECT",
    "RULE-SET,China-Site,DIRECT",
    "RULE-SET,Apple-CN,DIRECT",
    "RULE-SET,Apple-Tagged-CN,DIRECT",
    "RULE-SET,Microsoft-CN,DIRECT",
    "RULE-SET,Games-CN,DIRECT",
    "RULE-SET,Nvidia-CN,DIRECT"
  ];

  // 保留已有 AI 分组；无外部节点时，该分组原本就只有 DIRECT。
  const aiRules = [
    "RULE-SET,AI-Overseas,💬 AI"
  ];

  // 保留已有流媒体分组，已命中前面直连名单的域名不会进入此分组。
  const streamRules = [
    "RULE-SET,Streaming,📺 流媒体"
  ];

  // 已知需代理域名先按域名匹配，降低异常 DNS 结果对国内 IP 判断的影响。
  // 不再加载综合代理名单：其他未匹配域名会先判断国内 IP，再由 MATCH 代理兜底。
  const geoProxyRules = hasExternalProxies ? [
    "RULE-SET,GFW,🚀 节点选择"
  ] : [];

  // 内置 GEOIP 规则补充直连，不添加 no-resolve。
  // 允许为未匹配域名解析目标 IP，使未收录域名和部分国内 CDN 也能直连。
  // 判断依赖客户端的 DNS 与 GeoIP 数据；前面已命中的专项代理规则保持其优先级。
  const geoDirectRules = [
    "GEOIP,CN,DIRECT"
  ];

  // 白名单模式：只有命中前面直连规则的流量直连，其余默认代理。
  // 无外部节点时恢复原有的直连降级；海外 IP 本身不能证明网站需要代理。
  const finalMatchRule = [
    hasExternalProxies ? "MATCH,🚀 节点选择" : "MATCH,DIRECT"
  ];

  // 最终规则顺序：私有网络 → 直连域名 → AI → 流媒体 → GFW → 国内 IP → 代理兜底。
  // 统一通过规则数组展开，顺序即匹配优先级。
  config.rules = [
    ...privateDirectRules,
    ...domainDirectRules,
    ...aiRules,
    ...streamRules,
    ...geoProxyRules,
    ...geoDirectRules,
    ...finalMatchRule
  ];

  return config;
}