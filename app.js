/* ============================================
   JETRO DAILY — News Intelligence Engine
   Real feeds from ET, BusinessStandard, Mint,
   The Hindu, Inc42, TechCrunch, HN, VentureBeat
   ============================================ */

const JETRO = (() => {
    'use strict';

    // ─── RSS Feed Sources ─────────────────────────────
    // Using rss2json free API to parse RSS feeds
    const RSS_API = 'https://api.rss2json.com/v1/api.json?rss_url=';

    const FEEDS = [
        // Indian Business & Industry
        {
            url: 'https://economictimes.indiatimes.com/rssfeedstopstories.cms',
            source: 'Economic Times',
            category: 'business',
            priority: 1
        },
        {
            url: 'https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms',
            source: 'ET Tech',
            category: 'tech',
            priority: 1
        },
        {
            url: 'https://economictimes.indiatimes.com/small-biz/rssfeeds/5575607.cms',
            source: 'ET Startups',
            category: 'startups',
            priority: 1
        },
        {
            url: 'https://www.livemint.com/rss/technology',
            source: 'LiveMint',
            category: 'tech',
            priority: 1
        },
        {
            url: 'https://www.livemint.com/rss/companies',
            source: 'LiveMint',
            category: 'business',
            priority: 1
        },
        {
            url: 'https://www.thehindu.com/business/feeder/default.rss',
            source: 'The Hindu',
            category: 'business',
            priority: 2
        },
        {
            url: 'https://www.business-standard.com/rss/companies-101.rss',
            source: 'Business Standard',
            category: 'business',
            priority: 1
        },
        {
            url: 'https://www.business-standard.com/rss/technology-rss-7.rss',
            source: 'Business Standard',
            category: 'tech',
            priority: 1
        },
        {
            url: 'https://inc42.com/feed/',
            source: 'Inc42',
            category: 'startups',
            priority: 1
        },
        // Global Tech & AI
        {
            url: 'https://feeds.feedburner.com/TechCrunch/',
            source: 'TechCrunch',
            category: 'startups',
            priority: 2
        },
        {
            url: 'https://feeds.feedburner.com/venturebeat/SZYF',
            source: 'VentureBeat',
            category: 'ai',
            priority: 1
        },
        {
            url: 'https://www.technologyreview.com/feed/',
            source: 'MIT Tech Review',
            category: 'ai',
            priority: 1
        },
        {
            url: 'https://hbr.org/resources/xml/rss/hbr.xml',
            source: 'Harvard Business Review',
            category: 'consulting',
            priority: 2
        },
        {
            url: 'https://www.mckinsey.com/~/media/mckinsey/email/rss/mckinsey_featured_insights.rss',
            source: 'McKinsey Insights',
            category: 'consulting',
            priority: 1
        },
        {
            url: 'https://feeds.feedburner.com/oreilly/radar',
            source: "O'Reilly Radar",
            category: 'education',
            priority: 2
        },
        {
            url: 'https://arxiv.org/rss/cs.AI',
            source: 'ArXiv AI',
            category: 'ai',
            priority: 3
        }
    ];

    // ─── Category metadata ──────────────────────────
    const CATEGORIES = {
        ai: { label: 'AI & DEEP TECH', icon: '🤖', color: 'var(--cat-ai)' },
        startups: { label: 'STARTUPS & VC', icon: '🚀', color: 'var(--cat-startups)' },
        consulting: { label: 'CONSULTING', icon: '📊', color: 'var(--cat-consulting)' },
        tech: { label: 'TECHNOLOGY', icon: '⚡', color: 'var(--cat-tech)' },
        business: { label: 'BUSINESS & INDUSTRY', icon: '🏭', color: 'var(--cat-business)' },
        education: { label: 'LEARNING', icon: '📚', color: 'var(--cat-education)' }
    };

    // ─── State ──────────────────────────────────────
    let allArticles = [];
    let currentCategory = 'all';
    let fetchedCount = 0;

    // ─── Initialization ─────────────────────────────
    function init() {
        setDateInfo();
        setupNavigation();
        setupScrollButton();
        fetchAllFeeds();
    }

    // ─── Date & Edition ─────────────────────────────
    function setDateInfo() {
        const now = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const dateStr = now.toLocaleDateString('en-IN', options).toUpperCase();

        const dateEl = document.getElementById('header-date');
        if (dateEl) dateEl.textContent = dateStr;

        const editionEl = document.getElementById('edition-number');
        if (editionEl) {
            const dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
            editionEl.textContent = `VOL. ${now.getFullYear()} · NO. ${dayOfYear}`;
        }
    }

    // ─── Navigation ─────────────────────────────────
    function setupNavigation() {
        const nav = document.getElementById('nav');
        if (!nav) return;

        nav.addEventListener('click', (e) => {
            const btn = e.target.closest('.nav-btn');
            if (!btn) return;

            nav.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            currentCategory = btn.dataset.category;
            renderArticles();
            updateGridTitle();
        });
    }

    function updateGridTitle() {
        const titleEl = document.getElementById('grid-title');
        if (!titleEl) return;

        if (currentCategory === 'all') {
            titleEl.textContent = '📰 ALL SIGNALS';
        } else {
            const cat = CATEGORIES[currentCategory];
            titleEl.textContent = `${cat.icon} ${cat.label}`;
        }
    }

    // ─── Scroll Button ──────────────────────────────
    function setupScrollButton() {
        const btn = document.createElement('button');
        btn.className = 'scroll-top';
        btn.innerHTML = '↑';
        btn.id = 'scroll-top-btn';
        btn.setAttribute('aria-label', 'Scroll to top');
        document.body.appendChild(btn);

        btn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        window.addEventListener('scroll', () => {
            btn.classList.toggle('visible', window.scrollY > 600);
        }, { passive: true });
    }

    // ─── Fetch All Feeds ────────────────────────────
    async function fetchAllFeeds() {
        const promises = FEEDS.map(feed => fetchFeed(feed));
        const results = await Promise.allSettled(promises);

        results.forEach(result => {
            if (result.status === 'fulfilled' && result.value) {
                allArticles.push(...result.value);
            }
        });

        // Also fetch from Hacker News API (free, no RSS needed)
        try {
            const hnArticles = await fetchHackerNews();
            allArticles.push(...hnArticles);
        } catch (e) {
            console.warn('HN fetch failed:', e);
        }

        // Deduplicate by title similarity
        allArticles = deduplicateArticles(allArticles);

        // Sort by date (newest first)
        allArticles.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));

        // Render everything
        renderAll();
        hideLoading();
    }

    // ─── Fetch Single RSS Feed ──────────────────────
    async function fetchFeed(feedConfig) {
        try {
            const res = await fetch(RSS_API + encodeURIComponent(feedConfig.url), {
                signal: AbortSignal.timeout(8000)
            });
            const data = await res.json();

            if (data.status !== 'ok' || !data.items) return [];

            return data.items.map(item => ({
                title: cleanHTML(item.title || ''),
                excerpt: cleanHTML(item.description || item.content || '').slice(0, 280),
                link: item.link || '#',
                pubDate: item.pubDate || new Date().toISOString(),
                source: feedConfig.source,
                category: feedConfig.category,
                priority: feedConfig.priority,
                thumbnail: item.thumbnail || item.enclosure?.link || null
            })).filter(a => a.title && a.title.length > 10);
        } catch (e) {
            console.warn(`Feed error [${feedConfig.source}]:`, e.message);
            return [];
        }
    }

    // ─── Fetch Hacker News (Top Stories) ────────────
    async function fetchHackerNews() {
        try {
            const res = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json?limitToFirst=20&orderBy="$key"', {
                signal: AbortSignal.timeout(8000)
            });
            const ids = await res.json();
            const topIds = ids.slice(0, 15);

            const storyPromises = topIds.map(async (id) => {
                try {
                    const storyRes = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
                        signal: AbortSignal.timeout(5000)
                    });
                    return await storyRes.json();
                } catch { return null; }
            });

            const stories = await Promise.all(storyPromises);

            return stories
                .filter(s => s && s.title && s.url)
                .map(s => ({
                    title: s.title,
                    excerpt: `${s.score} points · ${s.descendants || 0} comments on Hacker News`,
                    link: s.url,
                    pubDate: new Date(s.time * 1000).toISOString(),
                    source: 'Hacker News',
                    category: classifyHNStory(s.title),
                    priority: 2,
                    thumbnail: null
                }));
        } catch (e) {
            console.warn('HN API error:', e);
            return [];
        }
    }

    // ─── Classify HN story into our categories ─────
    function classifyHNStory(title) {
        const t = title.toLowerCase();
        if (/\b(ai|machine learning|llm|gpt|neural|deep learning|transformer|openai|anthropic|gemini|diffusion|agi)\b/.test(t)) return 'ai';
        if (/\b(startup|funding|series [a-d]|vc|venture|yc|y combinator|acquisition|ipo|valuation)\b/.test(t)) return 'startups';
        if (/\b(consult|mckinsey|bain|bcg|deloitte|pwc|kpmg|advisory|strategy)\b/.test(t)) return 'consulting';
        if (/\b(learn|course|university|education|tutorial|teach|mooc|research paper)\b/.test(t)) return 'education';
        if (/\b(company|revenue|market|industry|finance|bank|gdp|trade|economy)\b/.test(t)) return 'business';
        return 'tech';
    }

    // ─── Deduplicate ────────────────────────────────
    function deduplicateArticles(articles) {
        const seen = new Set();
        return articles.filter(a => {
            const key = a.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 60);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }

    // ─── Clean HTML tags from text ──────────────────
    function cleanHTML(str) {
        const div = document.createElement('div');
        div.innerHTML = str;
        return div.textContent || div.innerText || '';
    }

    // ─── Time Ago ───────────────────────────────────
    function timeAgo(dateStr) {
        const now = new Date();
        const date = new Date(dateStr);
        const diffMs = now - date;
        const diffMin = Math.floor(diffMs / 60000);
        const diffHr = Math.floor(diffMs / 3600000);
        const diffDay = Math.floor(diffMs / 86400000);

        if (diffMin < 1) return 'JUST NOW';
        if (diffMin < 60) return `${diffMin}m AGO`;
        if (diffHr < 24) return `${diffHr}h AGO`;
        if (diffDay < 7) return `${diffDay}d AGO`;
        return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    }

    // ─── Render Everything ──────────────────────────
    function renderAll() {
        renderTicker();
        renderBreaking();
        renderHero();
        renderQuickBites();
        renderArticles();
        renderSmartStreaks();
        renderJargonDecoder();
    }

    // ─── Ticker ─────────────────────────────────────
    function renderTicker() {
        const container = document.getElementById('ticker-content');
        if (!container) return;

        // Use top headlines for ticker
        const tickerItems = allArticles.slice(0, 20);
        // Duplicate for seamless scroll
        const html = [...tickerItems, ...tickerItems].map(a =>
            `<span class="ticker-item">
                <span class="ticker-dot"></span>
                <strong>${a.source}:</strong> ${truncate(a.title, 80)}
            </span>`
        ).join('');

        container.innerHTML = html;
    }

    // ─── Breaking News ──────────────────────────────
    function renderBreaking() {
        const section = document.getElementById('breaking-section');
        if (!section || allArticles.length === 0) {
            if (section) section.style.display = 'none';
            return;
        }

        // Pick most recent high-priority article
        const breaking = allArticles.find(a => a.priority === 1) || allArticles[0];

        document.getElementById('breaking-headline').textContent = breaking.title;
        document.getElementById('breaking-source').textContent = `${breaking.source} · ${timeAgo(breaking.pubDate)}`;

        section.addEventListener('click', () => {
            window.open(breaking.link, '_blank', 'noopener');
        });
    }

    // ─── Hero Story ─────────────────────────────────
    function renderHero() {
        if (allArticles.length === 0) return;

        // Pick the best story — priority 1, longest title (usually most detailed)
        const candidates = allArticles.filter(a => a.priority === 1).slice(0, 10);
        const hero = candidates.sort((a, b) => b.title.length - a.title.length)[0] || allArticles[0];

        const cat = CATEGORIES[hero.category] || CATEGORIES.tech;

        document.getElementById('hero-category').textContent = cat.label;
        document.getElementById('hero-title').textContent = hero.title;
        document.getElementById('hero-excerpt').textContent = hero.excerpt || 'Read the full story for detailed analysis and implications.';
        document.getElementById('hero-source').textContent = hero.source;
        document.getElementById('hero-time').textContent = `· ${timeAgo(hero.pubDate)}`;
        document.getElementById('hero-link').href = hero.link;

        document.getElementById('hero-card').addEventListener('click', (e) => {
            if (e.target.tagName !== 'A') {
                window.open(hero.link, '_blank', 'noopener');
            }
        });
    }

    // ─── Quick Bites ────────────────────────────────
    function renderQuickBites() {
        const container = document.getElementById('quick-bites');
        if (!container) return;

        // Next 6 articles after hero
        const bites = allArticles.slice(1, 7);

        container.innerHTML = bites.map((a, i) => {
            const cat = CATEGORIES[a.category] || CATEGORIES.tech;
            return `
                <a class="bite-card" href="${a.link}" target="_blank" rel="noopener">
                    <span class="bite-number">0${i + 1}</span>
                    <div class="bite-content">
                        <div class="bite-title">${a.title}</div>
                        <div class="bite-meta">
                            <span class="bite-cat" style="color:${cat.color}; background: ${cat.color}15;">${cat.label}</span>
                            <span>· ${a.source}</span>
                            <span>· ${timeAgo(a.pubDate)}</span>
                        </div>
                    </div>
                </a>`;
        }).join('');
    }

    // ─── News Grid ──────────────────────────────────
    function renderArticles() {
        const grid = document.getElementById('news-grid');
        const countEl = document.getElementById('article-count');
        if (!grid) return;

        let filtered = currentCategory === 'all'
            ? allArticles
            : allArticles.filter(a => a.category === currentCategory);

        // Skip first 7 (used in hero + quick bites) when showing all
        const startIndex = currentCategory === 'all' ? 7 : 0;
        const articles = filtered.slice(startIndex);

        if (countEl) {
            countEl.textContent = `${articles.length} ARTICLES`;
        }

        if (articles.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📡</div>
                    <div class="empty-state-text">No signals in this category yet. Check back shortly.</div>
                </div>`;
            return;
        }

        grid.innerHTML = articles.map(a => {
            const cat = CATEGORIES[a.category] || CATEGORIES.tech;
            return `
                <a class="news-card" data-category="${a.category}" href="${a.link}" target="_blank" rel="noopener">
                    <span class="card-category" data-cat="${a.category}">${cat.label}</span>
                    <h3 class="card-title">${a.title}</h3>
                    ${a.excerpt ? `<p class="card-excerpt">${truncate(a.excerpt, 140)}</p>` : ''}
                    <div class="card-footer">
                        <span class="card-source">${a.source}</span>
                        <span class="card-time">${timeAgo(a.pubDate)}</span>
                        <span class="card-arrow">→</span>
                    </div>
                </a>`;
        }).join('');
    }

    // ─── Smart Streaks ──────────────────────────────
    function renderSmartStreaks() {
        const grid = document.getElementById('smart-grid');
        if (!grid) return;

        // Pick interesting articles from AI, consulting, education
        const smartCategories = ['ai', 'consulting', 'education'];
        const smartArticles = allArticles
            .filter(a => smartCategories.includes(a.category))
            .slice(0, 6);

        if (smartArticles.length === 0) {
            // Fallback curated content
            grid.innerHTML = getFallbackSmartStreaks();
            return;
        }

        grid.innerHTML = smartArticles.map(a => {
            const cat = CATEGORIES[a.category] || CATEGORIES.tech;
            return `
                <a class="smart-card" href="${a.link}" target="_blank" rel="noopener">
                    <div class="smart-icon">${cat.icon}</div>
                    <div class="smart-title">${a.title}</div>
                    <div class="smart-source">${a.source} · ${timeAgo(a.pubDate)}</div>
                </a>`;
        }).join('');
    }

    function getFallbackSmartStreaks() {
        const streaks = [
            { icon: '🤖', title: 'AI is reshaping enterprise consulting — McKinsey and BCG are deploying proprietary models internally', source: 'Industry Analysis' },
            { icon: '📈', title: 'India\'s startup ecosystem crossed $15B in funding — deep tech and climate tech lead the surge', source: 'Market Intelligence' },
            { icon: '🧠', title: 'The future of work: autonomous agents, not chatbots, will define the next productivity wave', source: 'Research Frontier' },
            { icon: '🏗️', title: 'Manufacturing 4.0: Indian conglomerates are investing heavily in AI-driven supply chain optimization', source: 'Industry Watch' },
            { icon: '📊', title: 'Management consulting firms are hiring more engineers than MBAs — a structural shift in the industry', source: 'Career Intelligence' },
            { icon: '🔬', title: 'ArXiv papers on multimodal AI and reasoning have surged 400% — here is what matters', source: 'Research Pulse' }
        ];

        return streaks.map(s => `
            <div class="smart-card">
                <div class="smart-icon">${s.icon}</div>
                <div class="smart-title">${s.title}</div>
                <div class="smart-source">${s.source}</div>
            </div>`
        ).join('');
    }

    // ─── Jargon Decoder ──────────────────────────────
    function renderJargonDecoder() {
        const grid = document.getElementById('jargon-grid');
        if (!grid) return;

        const JARGON_DB = [
            // Consulting classics
            {
                term: 'MECE',
                type: 'consulting',
                meaning: 'Mutually Exclusive, Collectively Exhaustive — the gold standard for structuring problems. Every category is distinct, nothing is left out.',
                example: '"Make sure your market segments are MECE before the partner review."'
            },
            {
                term: 'Boil the Ocean',
                type: 'consulting',
                meaning: 'Attempting to do something impossibly ambitious or broad. Usually a warning not to overscope.',
                example: '"We are not trying to boil the ocean here — focus on the top 3 revenue drivers."'
            },
            {
                term: 'Circle Back',
                type: 'consulting',
                meaning: 'To revisit a topic later. Often used to politely defer something without committing to a timeline.',
                example: '"Let us circle back on the pricing model after we have the Q3 data."'
            },
            {
                term: 'Deliverable',
                type: 'consulting',
                meaning: 'A tangible output or document produced as part of a project. The thing the client actually pays for.',
                example: '"The final deliverable is a 40-slide deck with an implementation roadmap."'
            },
            {
                term: 'Leverage',
                type: 'consulting',
                meaning: 'To use something (a resource, insight, or capability) to maximum strategic advantage.',
                example: '"We should leverage our existing data pipeline rather than building from scratch."'
            },
            {
                term: 'Blue Sky Thinking',
                type: 'consulting',
                meaning: 'Brainstorming without constraints. Dreaming big before reality checks kick in.',
                example: '"Let us start with some blue sky thinking before we scope the project."'
            },
            {
                term: 'Low-Hanging Fruit',
                type: 'consulting',
                meaning: 'Easy wins. Quick improvements that deliver value with minimal effort.',
                example: '"Automating invoice processing is low-hanging fruit — 2x ROI in 3 months."'
            },
            {
                term: 'Bandwidth',
                type: 'consulting',
                meaning: 'Capacity to take on work. Not about WiFi — about whether your team can handle more.',
                example: '"I do not have the bandwidth to take on another workstream this sprint."'
            },
            {
                term: 'Deck',
                type: 'consulting',
                meaning: 'A PowerPoint presentation. In consulting, this is essentially currency.',
                example: '"Ship the deck to the partner by EOD. Make sure the executive summary is tight."'
            },
            {
                term: 'Value Add',
                type: 'consulting',
                meaning: 'Something that genuinely creates additional value beyond the baseline.',
                example: '"The AI integration is a serious value add — it cuts processing time by 60%."'
            },
            // GenZ / Internet Culture
            {
                term: 'No Cap',
                type: 'genz',
                meaning: 'No lie, for real, genuinely true. Used to emphasize you are being completely honest.',
                example: '"That startup valuation is $2B pre-revenue — no cap, the market is wild."'
            },
            {
                term: 'Slay',
                type: 'genz',
                meaning: 'To absolutely crush it. To dominate or excel at something impressively.',
                example: '"The Q2 earnings report? Tesla absolutely slayed — 40% revenue growth."'
            },
            {
                term: 'Rent-Free',
                type: 'genz',
                meaning: 'When something occupies your mind constantly without effort. Cannot stop thinking about it.',
                example: '"The AI regulation debate is living rent-free in every VC\'s head right now."'
            },
            {
                term: 'Main Character Energy',
                type: 'genz',
                meaning: 'Moving through life with confidence, like you are the protagonist of the story.',
                example: '"Jensen Huang at GTC with the leather jacket — pure main character energy."'
            },
            {
                term: 'It\'s Giving...',
                type: 'genz',
                meaning: 'Used to describe the vibe or impression something gives off.',
                example: '"That startup pitch? It\'s giving billion-dollar unicorn with substance."'
            },
            {
                term: 'Lowkey / Highkey',
                type: 'genz',
                meaning: 'Lowkey = subtly, quietly. Highkey = openly, obviously. Degree of intensity.',
                example: '"I am lowkey excited about this merger but highkey worried about the integration."'
            },
            // Hybrid — where both worlds meet
            {
                term: 'Touch Grass',
                type: 'hybrid',
                meaning: 'Go outside. Step away from screens. Originally internet slang, now useful for 80-hour-week consultants.',
                example: '"You have been in the war room for 14 hours, please go touch grass."'
            },
            {
                term: 'Synergy (Unironic)',
                type: 'hybrid',
                meaning: 'When two things actually work better together. Overused in consulting, but sometimes the concept is real.',
                example: '"The AI-consulting synergy is real — not just a buzzword anymore."'
            }
        ];

        // Pick 6 random terms each time (variety per refresh)
        const shuffled = JARGON_DB.sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, 6);

        grid.innerHTML = selected.map(j => `
            <div class="jargon-card ${j.type}">
                <div class="jargon-header">
                    <span class="jargon-term">${j.term}</span>
                    <span class="jargon-type ${j.type}">${j.type === 'genz' ? 'GEN-Z' : j.type === 'hybrid' ? 'HYBRID' : 'CONSULTING'}</span>
                </div>
                <p class="jargon-meaning">${j.meaning}</p>
                <p class="jargon-example">${j.example}</p>
            </div>
        `).join('');
    }

    // ─── Utility: Truncate ──────────────────────────
    function truncate(str, len) {
        if (!str) return '';
        if (str.length <= len) return str;
        return str.slice(0, len).trim() + '…';
    }

    // ─── Hide Loading Screen ────────────────────────
    function hideLoading() {
        const loading = document.getElementById('loading-screen');
        const app = document.getElementById('app');

        setTimeout(() => {
            if (loading) loading.classList.add('fade-out');
            if (app) app.classList.remove('hidden');

            setTimeout(() => {
                if (loading) loading.style.display = 'none';
            }, 600);
        }, 500);
    }

    // ─── Public API ─────────────────────────────────
    return { init };
})();

// Boot
document.addEventListener('DOMContentLoaded', JETRO.init);
