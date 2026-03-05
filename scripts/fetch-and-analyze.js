// scripts/fetch-and-analyze.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const DASHSCOPE_API_KEY = process.env.DASHSCOPE_API_KEY;
const USERNAME = process.env.GITHUB_USERNAME || 'defaultuser233';

const CACHE_DIR = path.join(__dirname, '../.cache');
const CACHE_FILE = path.join(CACHE_DIR, 'ai-responses.json');
const DATA_FILE = path.join(__dirname, '../src/data/analysis.json');

// 确保缓存目录存在
if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
}

// 本地缓存操作
function getCache() {
    try {
        if (fs.existsSync(CACHE_FILE)) {
            return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
        }
    } catch (e) {
        console.warn('⚠️ 缓存读取失败:', e.message);
    }
    return {};
}

function setCache(key, value) {
    try {
        const cache = getCache();
        cache[key] = {
            data: value,
            timestamp: Date.now()
        };
        fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
    } catch (e) {
        console.warn('⚠️ 缓存写入失败:', e.message);
    }
}

function getCachedAI(promptHash) {
    const cache = getCache();
    const entry = cache[promptHash];
    if (!entry) return null;
    
    // 缓存24小时有效
    const TTL = 24 * 60 * 60 * 1000;
    if (Date.now() - entry.timestamp > TTL) {
        console.log('🕐 AI 缓存已过期，重新生成');
        return null;
    }
    console.log('✅ 使用缓存的 AI 分析');
    return entry.data;
}

// 生成缓存键
function hashPrompt(prompt) {
    return crypto.createHash('md5').update(prompt).digest('hex').slice(0, 16);
}

// 调用百炼 API
async function callQwen(prompt) {
    const promptHash = hashPrompt(prompt);
    const cached = getCachedAI(promptHash);
    if (cached) return cached;

    console.log('🤖 调用百炼 qwen-max-latest...');
    
    const response = await fetch('https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${DASHSCOPE_API_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'qwen-max-latest',
            input: {
                messages: [
                    { 
                        role: 'system', 
                        content: '你是一个毒舌但专业的代码项目分析师，擅长用幽默讽刺的方式指出开发者的 procrastination 问题。请用中文回答，语气要犀利但不过分伤人，适当使用emoji。' 
                    },
                    { role: 'user', content: prompt }
                ]
            },
            parameters: {
                result_format: 'message',
                max_tokens: 1500,
                temperature: 0.8
            }
        })
    });

    if (!response.ok) {
        throw new Error(`百炼 API ${response.status}: ${await response.text()}`);
    }

    const data = await response.json();
    const result = data.output.choices[0].message.content;
    
    // 缓存结果
    setCache(promptHash, result);
    return result;
}

// 拉取 GitHub 数据
async function fetchGitHub() {
    const headers = {
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'Project-Graveyard'
    };
    
    if (GITHUB_TOKEN) {
        headers['Authorization'] = `token ${GITHUB_TOKEN}`;
        console.log('🔑 使用 GitHub Token 认证');
    } else {
        console.warn('⚠️ 未使用 GitHub Token，可能限流');
    }

    console.log(`🔄 拉取 ${USERNAME} 的 GitHub 数据...`);
    
    const [reposRes, userRes] = await Promise.all([
        fetch(`https://api.github.com/users/${USERNAME}/repos?sort=pushed&per_page=100`, { headers }),
        fetch(`https://api.github.com/users/${USERNAME}`, { headers })
    ]);

    if (!reposRes.ok) {
        if (reposRes.status === 403) {
            throw new Error('GitHub API 限流，请设置 GITHUB_TOKEN');
        }
        if (reposRes.status === 404) {
            throw new Error(`用户 ${USERNAME} 不存在`);
        }
        throw new Error(`GitHub API ${reposRes.status}`);
    }

    const repos = await reposRes.json();
    const user = await userRes.json();

    console.log(`✅ 获取 ${repos.length} 个仓库`);

    // 精简数据
    const cleanRepos = repos.map(r => ({
        name: r.name,
        description: r.description,
        language: r.language,
        created_at: r.created_at,
        pushed_at: r.pushed_at,
        stargazers_count: r.stargazers_count,
        forks_count: r.forks_count,
        open_issues_count: r.open_issues_count,
        size: r.size,
        html_url: r.html_url,
        default_branch: r.default_branch
    }));

    return {
        user: {
            login: user.login,
            name: user.name,
            bio: user.bio,
            public_repos: user.public_repos,
            followers: user.followers,
            following: user.following,
            avatar_url: user.avatar_url,
            created_at: user.created_at
        },
        repos: cleanRepos
    };
}

// 本地分析（降级方案）
function localAnalysis(data) {
    const now = new Date();
    const repos = data.repos.map(r => {
        const pushed = new Date(r.pushed_at);
        const days = Math.floor((now - pushed) / (1000 * 60 * 60 * 24));
        return { ...r, days_since_push: days };
    });

    const stats = {
        total: repos.length,
        active: repos.filter(r => r.days_since_push <= 7).length,
        stalled: repos.filter(r => r.days_since_push > 7 && r.days_since_push <= 30).length,
        abandoned: repos.filter(r => r.days_since_push > 30).length,
        abandon_rate: Math.round((repos.filter(r => r.days_since_push > 30).length / repos.length) * 100)
    };

    const worst = repos.reduce((a, b) => a.days_since_push > b.days_since_push ? a : b);
    
    let roast = `**本地分析模式**（AI 服务不可用）\n\n`;
    roast += `你的烂尾率是 **${stats.abandon_rate}%**，`;
    
    if (stats.abandon_rate > 60) {
        roast += `属于"数字废墟"级别。`;
    } else if (stats.abandon_rate > 30) {
        roast += `属于"间歇性努力症"患者。`;
    } else {
        roast += ` surprisingly 还不错。`;
    }
    
    roast += `\n\n"${worst.name}" 已经沉睡 ${worst.days_since_push} 天，`;
    roast += worst.days_since_push > 60 ? `建议申报世界文化遗产。` : `建议检查一下是否还活着。`;
    roast += `\n\n**完成度评分: ${Math.max(1, 10 - Math.floor(stats.abandon_rate / 10))}/10**`;
    roast += `\n\n*配置 DASHSCOPE_API_KEY 获取 AI 毒舌评价*`;

    return { repos, stats, ai_analysis: roast };
}

// 主函数
async function main() {
    try {
        // 检查现有数据（增量更新）
        let existingData = null;
        try {
            if (fs.existsSync(DATA_FILE)) {
                existingData = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
                console.log('📁 发现现有数据:', new Date(existingData.fetched_at).toLocaleString());
            }
        } catch (e) {}

        // 拉取 GitHub 数据
        const githubData = await fetchGitHub();
        
        // 检查是否有变化（对比仓库数量和最晚提交时间）
        if (existingData) {
            const latestExisting = Math.max(...existingData.repos.map(r => 
                new Date(r.pushed_at).getTime()
            ));
            const latestNew = Math.max(...githubData.repos.map(r => 
                new Date(r.pushed_at).getTime()
            ));
            
            if (latestNew === latestExisting && githubData.repos.length === existingData.repos.length) {
                console.log('✅ 数据无变化，跳过分析');
                console.log('💡 如需强制刷新，删除 src/data/analysis.json 重新运行');
                process.exit(0);
            }
            console.log('🔄 检测到数据变化，重新分析');
        }

        // 计算统计数据
        const now = new Date();
        const repoStats = githubData.repos.map(r => {
            const pushed = new Date(r.pushed_at);
            const days = Math.floor((now - pushed) / (1000 * 60 * 60 * 24));
            return { ...r, days_since_push: days };
        });

        const stats = {
            total: githubData.repos.length,
            active: repoStats.filter(r => r.days_since_push <= 7).length,
            stalled: repoStats.filter(r => r.days_since_push > 7 && r.days_since_push <= 30).length,
            abandoned: repoStats.filter(r => r.days_since_push > 30).length,
            abandon_rate: Math.round((repoStats.filter(r => r.days_since_push > 30).length / githubData.repos.length) * 100)
        };

        // AI 分析
        let ai_analysis;
        if (DASHSCOPE_API_KEY) {
            const prompt = `
请分析以下 GitHub 用户的项目状况，给出毒舌但有趣的评价：

用户: ${githubData.user.name || githubData.user.login} (${githubData.user.login})
签名: ${githubData.user.bio || '无'}
公开仓库数: ${stats.total}
粉丝数: ${githubData.user.followers}

项目列表（按最近提交排序）:
${repoStats.slice(0, 8).map(r => `
- ${r.name} (${r.language || '未知语言'}): ${r.description || '无描述'}
  最后提交: ${r.days_since_push}天前, ⭐${r.stargazers_count}, 🐛${r.open_issues_count}
`).join('')}

统计数据:
- 活跃项目(≤7天): ${stats.active}个
- 停滞项目(8-30天): ${stats.stalled}个  
- 弃坑项目(>30天): ${stats.abandoned}个
- 烂尾率: ${stats.abandon_rate}%

请提供:
1. 总体评价（50字内，毒舌风格，带emoji）
2. 每个烂尾项目的简短点评（特别是>${30}天的）
3. 给开发者的一条"忠告"
4. 用1-10分评价"项目完成度"，并说明理由
`;

            try {
                ai_analysis = await callQwen(prompt);
            } catch (e) {
                console.warn('⚠️ AI 分析失败，使用本地降级:', e.message);
                ai_analysis = localAnalysis({ repos: repoStats, stats }).ai_analysis;
            }
        } else {
            console.log('ℹ️ 未配置百炼 API，使用本地分析');
            ai_analysis = localAnalysis({ repos: repoStats, stats }).ai_analysis;
        }

        // 构建最终结果
        const result = {
            fetched_at: new Date().toISOString(),
            user: githubData.user,
            repos: repoStats,
            stats,
            ai_analysis
        };

        // 写入文件
        const dataDir = path.dirname(DATA_FILE);
        if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
        }
        
        fs.writeFileSync(DATA_FILE, JSON.stringify(result, null, 2));
        
        console.log('\n✅ 分析完成');
        console.log(`📊 烂尾率: ${stats.abandon_rate}%`);
        console.log(`🔥 活跃: ${stats.active} | ⏸️ 停滞: ${stats.stalled} | 💀 弃坑: ${stats.abandoned}`);
        console.log(`📁 数据已保存: ${DATA_FILE}`);
        
        // 显示 AI 分析摘要
        const summary = ai_analysis.split('\n')[0].slice(0, 50);
        console.log(`🤖 AI评价: ${summary}...`);

    } catch (error) {
        console.error('\n❌ 错误:', error.message);
        
        // 如果有旧数据，保留
        if (fs.existsSync(DATA_FILE)) {
            console.log('💡 保留现有数据，未覆盖');
        }
        
        process.exit(1);
    }
}

main();
