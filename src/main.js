import analysis from './data/analysis.json';

function render() {
    const { user, repos, stats, ai_analysis, fetched_at } = analysis;
    
    // 隐藏加载，显示内容
    document.getElementById('loading').style.display = 'none';
    document.getElementById('content').style.display = 'block';
    
    // 更新时间
    document.getElementById('updateTime').textContent = 
        new Date(fetched_at).toLocaleString('zh-CN');
    
    // AI 分析内容（支持 Markdown 简单渲染）
    const aiContent = document.getElementById('aiContent');
    aiContent.innerHTML = ai_analysis
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br>');
    
    // 统计
    document.getElementById('statsGrid').innerHTML = `
        <div class="stat-card">
            <div class="stat-value">${stats.total}</div>
            <div class="stat-label">公开仓库</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${stats.abandon_rate}%</div>
            <div class="stat-label">烂尾率</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${stats.abandoned}</div>
            <div class="stat-label">已弃坑</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${stats.active}</div>
            <div class="stat-label">存活中</div>
        </div>
    `;
    
    // 项目列表
    const now = new Date();
    const list = document.getElementById('projectList');
    
    list.innerHTML = repos.map(repo => {
        const days = repo.days_since_push || 
            Math.floor((now - new Date(repo.pushed_at)) / (1000 * 60 * 60 * 24));
        
        let status = 'active';
        let statusText = '活跃';
        if (days > 30) {
            status = 'abandoned';
            statusText = '已弃坑';
        } else if (days > 7) {
            status = 'stalled';
            statusText = '停滞';
        }
        
        return `
            <div class="project-item ${status}">
                <div class="project-info">
                    <h3>${repo.name}</h3>
                    <div class="project-meta">${repo.description || '无描述'} · ${repo.language || '未知'}</div>
                    <div class="project-stats">
                        沉默 ${days} 天 · ⭐ ${repo.stargazers_count} · 🐛 ${repo.open_issues_count}
                    </div>
                </div>
                <div class="status-badge status-${status}">${statusText}</div>
            </div>
        `;
    }).join('');
}

render();