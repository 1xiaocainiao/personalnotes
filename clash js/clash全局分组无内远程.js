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
    }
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

  // --- 2. 提取所有节点名称 ---
  const allProxyNames = [...new Set(
    config.proxies.map(p => p.name)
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
      name: "🛑 广告拦截",
      type: "select",
      proxies: ["REJECT", "DIRECT"]
    });

    mainGroups.push({
      name: "🎯 全球直连",
      type: "select",
      proxies: ["DIRECT", "🚀 节点选择", "♻️ 自动选择"]
    });
  } else {
    mainGroups.push({ name: "💬 AI", type: "select", proxies: ["DIRECT"] });
    mainGroups.push({ name: "📺 流媒体", type: "select", proxies: ["DIRECT"] });
    mainGroups.push({ name: "🛑 广告拦截", type: "select", proxies: ["REJECT", "DIRECT"] });
    mainGroups.push({ name: "🎯 全球直连", type: "select", proxies: ["DIRECT"] });
  }

  // --- 5. 重建 proxy-groups ---
  config["proxy-groups"] = [
    ...mainGroups,
    ...regionGroups
  ];

  // --- 5.5 添加远程规则集 (rule-providers) ---
  config["rule-providers"] = config["rule-providers"] || {};
  config["rule-providers"]["adblock"] = {
    type: "http",
    behavior: "domain",
    format: "mrs",
    url: "https://raw.githubusercontent.com/217heidai/adblockfilters/dist/adblockmihomolite.mrs",
    path: "./ruleset/adblockmihomolite.mrs",
    interval: 86400
  };

  // --- 6. 规则覆写 ---

  // 私有域名读取 geosite.dat，私有 IP 读取 geoip.dat，均直接连接。
  const privateDirectRules = [
    "GEOSITE,private,DIRECT",
    "GEOIP,private,DIRECT,no-resolve"
  ];

  // 广告拦截规则放在国内直连之前，避免国内广告域名被提前放行。
  const adBlockRules = [
    "RULE-SET,adblock,🛑 广告拦截"
  ];

  // 国内及已知适合大陆直连的域名优先。
  const domainDirectRules = [
    "GEOSITE,cn,DIRECT",
    "GEOSITE,geolocation-cn,DIRECT",
    "GEOSITE,apple-cn,DIRECT",
    "GEOSITE,apple@cn,DIRECT",
    "GEOSITE,microsoft@cn,DIRECT",
    "GEOSITE,category-games@cn,DIRECT",
    "GEOSITE,nvidia@cn,DIRECT"
  ];

  const aiRules = [
    "GEOSITE,category-ai-!cn,💬 AI"
  ];

  const streamRules = [
    "GEOSITE,category-entertainment,📺 流媒体"
  ];

  const geoProxyRules = hasExternalProxies ? [
    "GEOSITE,gfw,🚀 节点选择"
  ] : [];

  const geoDirectRules = [
    "GEOIP,CN,DIRECT"
  ];

  const finalMatchRule = [
    hasExternalProxies ? "MATCH,🚀 节点选择" : "MATCH,DIRECT"
  ];

  config.rules = [
    ...privateDirectRules,
    ...adBlockRules,
    ...domainDirectRules,
    ...aiRules,
    ...streamRules,
    ...geoProxyRules,
    ...geoDirectRules,
    ...finalMatchRule
  ];

  return config;
}