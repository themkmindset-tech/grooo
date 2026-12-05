'use strict';

const { slugify } = require('./seo');

const FIFTY_CONTENT_TOPICS = [
  // Cluster A — Main WhatsApp group keywords (1-10)
  { num: 1, cluster: 'Cluster A: Main WhatsApp Keywords', title: '10,000+ WhatsApp Group Links – Join Active Groups in India', kw: 'WhatsApp group links', slug: 'whatsapp-group-links-india', intent: 'hub', category: null, language: null, country: 'India' },
  { num: 2, cluster: 'Cluster A: Main WhatsApp Keywords', title: 'Best WhatsApp Groups to Join in 2026', kw: 'Best WhatsApp groups', slug: 'best-whatsapp-groups-2026', intent: 'guide', category: null, language: 'English', country: 'India' },
  { num: 3, cluster: 'Cluster A: Main WhatsApp Keywords', title: 'Free WhatsApp Group Links – Discover Active Communities', kw: 'Free WhatsApp group links', slug: 'free-whatsapp-group-links', intent: 'guide', category: null, language: 'English', country: 'Global' },
  { num: 4, cluster: 'Cluster A: Main WhatsApp Keywords', title: 'Latest WhatsApp Group Links Updated Daily', kw: 'Latest WhatsApp group links', slug: 'latest-whatsapp-group-links', intent: 'guide', category: null, language: 'English', country: 'India' },
  { num: 5, cluster: 'Cluster A: Main WhatsApp Keywords', title: 'How to Find and Join WhatsApp Groups Safely', kw: 'How to join WhatsApp groups', slug: 'how-to-join-whatsapp-groups-safely', intent: 'guide', category: null, language: 'English', country: 'Global' },
  { num: 6, cluster: 'Cluster A: Main WhatsApp Keywords', title: 'How to Create and Share a WhatsApp Group Invite Link', kw: 'WhatsApp group invite link', slug: 'how-to-create-share-whatsapp-group-invite-link', intent: 'guide', category: null, language: 'English', country: 'Global' },
  { num: 7, cluster: 'Cluster A: Main WhatsApp Keywords', title: 'How to Submit Your WhatsApp Group Link for Free', kw: 'Submit WhatsApp group link', slug: 'how-to-submit-whatsapp-group-link-free', intent: 'guide', category: null, language: 'English', country: 'Global' },
  { num: 8, cluster: 'Cluster A: Main WhatsApp Keywords', title: "WhatsApp Groups vs WhatsApp Channels: What's the Difference?", kw: 'WhatsApp groups vs channels', slug: 'whatsapp-channels-vs-groups-privacy-guide', intent: 'guide', category: null, language: 'English', country: 'Global' },
  { num: 9, cluster: 'Cluster A: Main WhatsApp Keywords', title: 'How to Find Active WhatsApp Groups Without Spam', kw: 'Active WhatsApp groups', slug: 'find-active-whatsapp-groups-without-spam', intent: 'guide', category: null, language: 'English', country: 'Global' },
  { num: 10, cluster: 'Cluster A: Main WhatsApp Keywords', title: 'How to Identify Fake and Expired WhatsApp Group Links', kw: 'Expired WhatsApp group links', slug: 'verify-active-community-invite-links-avoid-scams', intent: 'guide', category: null, language: 'English', country: 'Global' },

  // Cluster B — Education and student communities (11-20)
  { num: 11, cluster: 'Cluster B: Education & Students', title: 'Best Education WhatsApp Group Links for Students in India', kw: 'Education WhatsApp groups', slug: 'education-whatsapp-group-links-india', intent: 'guide', category: 'Education & Study', language: 'English', country: 'India' },
  { num: 12, cluster: 'Cluster B: Education & Students', title: 'Free Online Study WhatsApp Groups for School Students', kw: 'Study WhatsApp groups', slug: 'free-online-study-whatsapp-groups', intent: 'guide', category: 'Education & Study', language: 'English', country: 'India' },
  { num: 13, cluster: 'Cluster B: Education & Students', title: 'College Students WhatsApp Groups – Share Notes and Resources', kw: 'College WhatsApp groups', slug: 'college-students-whatsapp-groups-notes', intent: 'guide', category: 'Education & Study', language: 'English', country: 'India' },
  { num: 14, cluster: 'Cluster B: Education & Students', title: 'NEET Preparation WhatsApp Group Links', kw: 'NEET WhatsApp groups', slug: 'neet-preparation-whatsapp-group-links', intent: 'guide', category: 'Education & Study', language: 'English', country: 'India' },
  { num: 15, cluster: 'Cluster B: Education & Students', title: 'JEE Preparation WhatsApp Group Links', kw: 'JEE WhatsApp groups', slug: 'jee-preparation-whatsapp-group-links', intent: 'guide', category: 'Education & Study', language: 'English', country: 'India' },
  { num: 16, cluster: 'Cluster B: Education & Students', title: 'UPSC Preparation WhatsApp Groups for Aspirants', kw: 'UPSC WhatsApp groups', slug: 'upsc-preparation-whatsapp-groups', intent: 'guide', category: 'Education & Study', language: 'Hindi', country: 'India' },
  { num: 17, cluster: 'Cluster B: Education & Students', title: 'TNPSC Preparation WhatsApp Groups in Tamil Nadu', kw: 'TNPSC WhatsApp groups', slug: 'tnpsc-preparation-whatsapp-groups-tamil-nadu', intent: 'guide', category: 'Education & Study', language: 'Tamil', country: 'India', state: 'Tamil Nadu' },
  { num: 18, cluster: 'Cluster B: Education & Students', title: 'Government Exam Preparation WhatsApp Groups in India', kw: 'Government exam WhatsApp groups', slug: 'government-exam-prep-whatsapp-groups-india', intent: 'guide', category: 'Education & Study', language: 'English', country: 'India' },
  { num: 19, cluster: 'Cluster B: Education & Students', title: 'English Speaking Practice WhatsApp Groups', kw: 'English speaking WhatsApp groups', slug: 'english-speaking-practice-whatsapp-groups', intent: 'guide', category: 'Education & Study', language: 'English', country: 'Global' },
  { num: 20, cluster: 'Cluster B: Education & Students', title: 'Programming and Coding WhatsApp Groups for Beginners', kw: 'Coding WhatsApp groups', slug: 'programming-coding-whatsapp-groups-beginners', intent: 'guide', category: 'Tech & Dev', language: 'English', country: 'Global' },

  // Cluster C — Jobs and career communities (21-28)
  { num: 21, cluster: 'Cluster C: Jobs & Career', title: 'Latest Job Vacancy WhatsApp Group Links in India', kw: 'Job WhatsApp groups', slug: 'latest-job-vacancy-whatsapp-groups-india', intent: 'guide', category: 'Jobs & Hiring', language: 'English', country: 'India' },
  { num: 22, cluster: 'Cluster C: Jobs & Career', title: 'Government Job Alert WhatsApp Groups', kw: 'Government job WhatsApp groups', slug: 'government-job-alert-whatsapp-groups', intent: 'guide', category: 'Jobs & Hiring', language: 'English', country: 'India' },
  { num: 23, cluster: 'Cluster C: Jobs & Career', title: 'IT Jobs WhatsApp Groups for Freshers', kw: 'IT jobs WhatsApp groups', slug: 'it-jobs-whatsapp-groups-freshers', intent: 'guide', category: 'Jobs & Hiring', language: 'English', country: 'India' },
  { num: 24, cluster: 'Cluster C: Jobs & Career', title: 'Work From Home Job WhatsApp Groups', kw: 'Work from home WhatsApp groups', slug: 'work-from-home-job-whatsapp-groups', intent: 'guide', category: 'Jobs & Hiring', language: 'English', country: 'Global' },
  { num: 25, cluster: 'Cluster C: Jobs & Career', title: 'Internship WhatsApp Groups for College Students', kw: 'Internship WhatsApp groups', slug: 'internship-whatsapp-groups-college-students', intent: 'guide', category: 'Jobs & Hiring', language: 'English', country: 'India' },
  { num: 26, cluster: 'Cluster C: Jobs & Career', title: 'Chennai Job Vacancy WhatsApp Groups', kw: 'Chennai job WhatsApp groups', slug: 'chennai-job-vacancy-whatsapp-groups', intent: 'guide', category: 'Jobs & Hiring', language: 'Tamil', country: 'India', state: 'Tamil Nadu', city: 'Chennai' },
  { num: 27, cluster: 'Cluster C: Jobs & Career', title: 'Bangalore IT Job WhatsApp Groups', kw: 'Bangalore job WhatsApp groups', slug: 'bangalore-it-job-whatsapp-groups', intent: 'guide', category: 'Jobs & Hiring', language: 'English', country: 'India', state: 'Karnataka', city: 'Bengaluru' },
  { num: 28, cluster: 'Cluster C: Jobs & Career', title: 'Resume and Interview Preparation WhatsApp Groups', kw: 'Interview preparation WhatsApp groups', slug: 'resume-interview-prep-whatsapp-groups', intent: 'guide', category: 'Jobs & Hiring', language: 'English', country: 'Global' },

  // Cluster D — Business, technology and finance (29-36)
  { num: 29, cluster: 'Cluster D: Business, Tech & Finance', title: 'Business WhatsApp Group Links for Entrepreneurs', kw: 'Business WhatsApp groups', slug: 'business-whatsapp-group-links-entrepreneurs', intent: 'guide', category: 'Finance & Business', language: 'English', country: 'India' },
  { num: 30, cluster: 'Cluster D: Business, Tech & Finance', title: 'Small Business Owners WhatsApp Groups in India', kw: 'Small business WhatsApp groups', slug: 'small-business-owners-whatsapp-groups-india', intent: 'guide', category: 'Finance & Business', language: 'English', country: 'India' },
  { num: 31, cluster: 'Cluster D: Business, Tech & Finance', title: 'Digital Marketing WhatsApp Groups for Professionals', kw: 'Digital marketing WhatsApp groups', slug: 'digital-marketing-whatsapp-groups', intent: 'guide', category: 'Finance & Business', language: 'English', country: 'Global' },
  { num: 32, cluster: 'Cluster D: Business, Tech & Finance', title: 'AI and Machine Learning WhatsApp Groups', kw: 'AI WhatsApp groups', slug: 'ai-machine-learning-whatsapp-groups', intent: 'guide', category: 'Tech & Dev', language: 'English', country: 'Global' },
  { num: 33, cluster: 'Cluster D: Business, Tech & Finance', title: 'Software Developers WhatsApp Groups', kw: 'Developer WhatsApp groups', slug: 'software-developers-whatsapp-groups', intent: 'guide', category: 'Tech & Dev', language: 'English', country: 'Global' },
  { num: 34, cluster: 'Cluster D: Business, Tech & Finance', title: 'Freelancing WhatsApp Groups for Beginners', kw: 'Freelancing WhatsApp groups', slug: 'freelancing-whatsapp-groups-beginners', intent: 'guide', category: 'Finance & Business', language: 'English', country: 'Global' },
  { num: 35, cluster: 'Cluster D: Business, Tech & Finance', title: 'Startup Founders WhatsApp Groups in India', kw: 'Startup founders WhatsApp groups', slug: 'startup-founders-whatsapp-groups-india', intent: 'guide', category: 'Finance & Business', language: 'English', country: 'India' },
  { num: 36, cluster: 'Cluster D: Business, Tech & Finance', title: 'Finance and Personal Budgeting WhatsApp Groups', kw: 'Finance WhatsApp groups', slug: 'finance-personal-budgeting-whatsapp-groups', intent: 'guide', category: 'Finance & Business', language: 'English', country: 'India' },

  // Cluster E — Regional and language communities (37-44)
  { num: 37, cluster: 'Cluster E: Regional & Language', title: 'Tamil WhatsApp Group Links – Join Tamil Communities', kw: 'Tamil WhatsApp groups', slug: 'tamil-whatsapp-groups', intent: 'hub', category: null, language: 'Tamil', country: 'India' },
  { num: 38, cluster: 'Cluster E: Regional & Language', title: 'Telugu WhatsApp Group Links', kw: 'Telugu WhatsApp groups', slug: 'telugu-whatsapp-group-links', intent: 'guide', category: null, language: 'Telugu', country: 'India' },
  { num: 39, cluster: 'Cluster E: Regional & Language', title: 'Malayalam WhatsApp Group Links', kw: 'Malayalam WhatsApp groups', slug: 'malayalam-whatsapp-group-links', intent: 'guide', category: null, language: 'Malayalam', country: 'India' },
  { num: 40, cluster: 'Cluster E: Regional & Language', title: 'Kannada WhatsApp Group Links', kw: 'Kannada WhatsApp groups', slug: 'kannada-whatsapp-group-links', intent: 'guide', category: null, language: 'Kannada', country: 'India' },
  { num: 41, cluster: 'Cluster E: Regional & Language', title: 'Hindi WhatsApp Group Links', kw: 'Hindi WhatsApp groups', slug: 'hindi-whatsapp-group-links', intent: 'guide', category: null, language: 'Hindi', country: 'India' },
  { num: 42, cluster: 'Cluster E: Regional & Language', title: 'Marathi WhatsApp Group Links', kw: 'Marathi WhatsApp groups', slug: 'marathi-whatsapp-group-links', intent: 'guide', category: null, language: 'Marathi', country: 'India' },
  { num: 43, cluster: 'Cluster E: Regional & Language', title: 'WhatsApp Group Links for Tamil Nadu People', kw: 'Tamil Nadu WhatsApp groups', slug: 'tamil-nadu-whatsapp-groups', intent: 'hub', category: null, language: 'Tamil', country: 'India', state: 'Tamil Nadu' },
  { num: 44, cluster: 'Cluster E: Regional & Language', title: 'WhatsApp Group Links for Indians Living Abroad', kw: 'NRI WhatsApp groups', slug: 'nri-indians-living-abroad-whatsapp-groups', intent: 'guide', category: null, language: 'English', country: 'Global' },

  // Cluster F — Entertainment and lifestyle (45-50)
  { num: 45, cluster: 'Cluster F: Entertainment & Lifestyle', title: 'Cricket WhatsApp Group Links for Cricket Fans', kw: 'Cricket WhatsApp groups', slug: 'cricket-whatsapp-group-links', intent: 'guide', category: 'News & Local', language: 'English', country: 'India' },
  { num: 46, cluster: 'Cluster F: Entertainment & Lifestyle', title: 'Gaming WhatsApp Groups for Mobile and PC Gamers', kw: 'Gaming WhatsApp groups', slug: 'gaming-whatsapp-groups-mobile-pc', intent: 'guide', category: 'News & Local', language: 'English', country: 'Global' },
  { num: 47, cluster: 'Cluster F: Entertainment & Lifestyle', title: 'Movie and Entertainment WhatsApp Groups', kw: 'Movie WhatsApp groups', slug: 'movie-entertainment-whatsapp-groups', intent: 'guide', category: 'News & Local', language: 'English', country: 'India' },
  { num: 48, cluster: 'Cluster F: Entertainment & Lifestyle', title: 'Photography WhatsApp Groups for Photographers', kw: 'Photography WhatsApp groups', slug: 'photography-whatsapp-groups', intent: 'guide', category: 'News & Local', language: 'English', country: 'Global' },
  { num: 49, cluster: 'Cluster F: Entertainment & Lifestyle', title: 'Travel WhatsApp Groups for Travellers', kw: 'Travel WhatsApp groups', slug: 'travel-whatsapp-groups-travellers', intent: 'guide', category: 'News & Local', language: 'English', country: 'Global' },
  { num: 50, cluster: 'Cluster F: Entertainment & Lifestyle', title: 'Fitness and Healthy Lifestyle WhatsApp Groups', kw: 'Fitness WhatsApp groups', slug: 'fitness-healthy-lifestyle-whatsapp-groups', intent: 'guide', category: 'News & Local', language: 'English', country: 'Global' }
];

function seedContentTopics(db) {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM content_topics').get();
  if (existing.count > 0) return 0;

  const now = new Date().toISOString();
  const findArticle = db.prepare('SELECT id, status FROM articles WHERE slug = ?');
  const findSeoPage = db.prepare('SELECT id FROM seo_pages WHERE slug_path = ?');
  const insert = db.prepare(`
    INSERT INTO content_topics (
      topic_number, cluster, title, primary_keyword, target_slug, intent_type,
      category, language, country, state, city, status, article_id, seo_page_id, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec('BEGIN;');
  try {
    for (const t of FIFTY_CONTENT_TOPICS) {
      const art = findArticle.get(t.slug);
      const seoPage = findSeoPage.get(`/${t.slug}/`);
      let status = 'planned';
      if (art) status = art.status === 'published' ? 'published' : 'drafted';
      else if (seoPage) status = 'published';

      insert.run(
        t.num,
        t.cluster,
        t.title,
        t.kw,
        t.slug,
        t.intent,
        t.category || null,
        t.language || null,
        t.country || 'India',
        t.state || null,
        t.city || null,
        status,
        art ? art.id : null,
        seoPage ? seoPage.id : null,
        now
      );
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
  return FIFTY_CONTENT_TOPICS.length;
}

function findMatchingListingsForTopic(db, topic, limit = 8) {
  const clauses = ["status = 'active'"];
  const params = [];
  if (topic.country && topic.country !== 'Global') {
    clauses.push('country = ?');
    params.push(topic.country);
  }
  if (topic.state) {
    clauses.push('state = ?');
    params.push(topic.state);
  }
  if (topic.city) {
    clauses.push('city = ?');
    params.push(topic.city);
  }
  if (topic.language) {
    clauses.push('language = ?');
    params.push(topic.language);
  }
  if (topic.category) {
    clauses.push('category = ?');
    params.push(topic.category);
  }
  return db
    .prepare(`SELECT * FROM listings WHERE ${clauses.join(' AND ')} ORDER BY verified DESC, join_clicks DESC, id DESC LIMIT ?`)
    .all(...params, limit);
}

function generateGeoDraftFromTopic(db, topic) {
  const slug = slugify(topic.target_slug || topic.title).slice(0, 100);
  const existing = db.prepare('SELECT * FROM articles WHERE slug = ?').get(slug);
  if (existing) {
    return { article: existing, alreadyExists: true };
  }

  const matches = findMatchingListingsForTopic(db, topic, 6);
  const scopeBits = [topic.city, topic.state, topic.language, topic.category, topic.country].filter(Boolean);
  const scopeText = scopeBits.length > 0 ? scopeBits.join(', ') : 'global communities';
  const platforms = [...new Set(matches.map((m) => m.platform))];
  const platformText = platforms.length > 0 ? platforms.join(', ') : 'WhatsApp, Arattai, and Telegram';

  const geoAnswer = `${topic.title} helps people discover active ${topic.primary_keyword} across ${scopeText}. JoinGroupLinks checks public invite links before listing, displays privacy differences between open Groups and phone-private Channels, and surfaces verified ${platformText} communities so you can join safely with no login required.`;

  const listingsSection =
    matches.length > 0
      ? matches
          .map(
            (m) =>
              `- [${m.title}](${m.canonical_path || `/group/${m.id}/`}) — ${m.platform} ${m.type} (${m.country}${m.city ? ` · ${m.city}` : ''} · ${m.language})`
          )
          .join('\n')
      : '- Verified listings for this topic are currently reviewed as community admins submit active HTTPS invite links.';

  const bodyMarkdown = `## What This Community Category Covers

${topic.primary_keyword} connect members looking for moderated, topic-focused updates across ${scopeText}. Rather than joining unverified invite links, review the platform type, language, and verification timestamp first.

## Who Should Join & What You Will Learn

- Members interested in **${topic.category || topic.primary_keyword}** discussions, resource sharing, and verified announcements.
- Readers comparing **Groups** (two-way discussion) vs **Channels** (phone-number private broadcast updates).
- Available languages and regions covered: **${topic.language || 'English & regional languages'}** in **${topic.city || topic.state || topic.country || 'India & Global'}**.

## Verified Public Communities

${listingsSection}

## Safety & Editorial Review Standards

- Never share OTPs, UPI PINs, banking credentials, or identity documents inside public groups.
- Use one-way broadcast **Channels** when you want updates without exposing your phone number.
- Report dead or spam invite links on any community page for prompt review.`;

  const faqs = [
    {
      q: `What are ${topic.primary_keyword}?`,
      a: `They are public messaging communities focused on ${topic.category || topic.primary_keyword} where members share verified resources and updates.`
    },
    {
      q: `Are ${topic.primary_keyword} free to join?`,
      a: `Yes, public invite links in JoinGroupLinks are free to browse and join without creating an account, subject to each group's admin rules.`
    },
    {
      q: 'Does joining expose my phone number?',
      a: 'Standard public WhatsApp and Arattai groups can expose your number to participants, whereas Channels and Telegram/Discord communities keep your number hidden.'
    },
    {
      q: 'How can a group admin submit an invite link?',
      a: 'Use the Submit Link form on the homepage with a valid HTTPS invite URL, category, language, and clear community description.'
    }
  ];

  const seoTitle = `${topic.title} — Join Group Link`.slice(0, 155);
  const metaDescription = `Explore ${topic.primary_keyword} across ${scopeText}. Verified active invites, privacy notices, and FAQs on JoinGroupLinks.`.slice(0, 160);
  const excerpt = geoAnswer.slice(0, 260);
  const now = new Date().toISOString();

  const res = db
    .prepare(
      `INSERT INTO articles (
        slug, title, seo_title, meta_description, excerpt, body_markdown,
        category, author, status, geo_answer, faq_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Editorial Team', 'draft', ?, ?, ?, ?)`
    )
    .run(
      slug,
      topic.title,
      seoTitle,
      metaDescription,
      excerpt,
      bodyMarkdown,
      topic.category || 'SEO & GEO Guides',
      geoAnswer,
      JSON.stringify(faqs),
      now,
      now
    );

  const articleId = Number(res.lastInsertRowid);
  db.prepare("UPDATE content_topics SET status = 'drafted', article_id = ?, updated_at = ? WHERE id = ?").run(
    articleId,
    now,
    topic.id
  );

  const created = db.prepare('SELECT * FROM articles WHERE id = ?').get(articleId);
  return { article: created, alreadyExists: false };
}

module.exports = {
  FIFTY_CONTENT_TOPICS,
  seedContentTopics,
  generateGeoDraftFromTopic
};
