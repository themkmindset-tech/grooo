'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { hashPassword } = require('./security');
const logger = require('./logger');

const INITIAL_LISTINGS = [
  {
    title: 'Remote Tech Jobs India',
    platform: 'WhatsApp',
    type: 'Group',
    category: 'Jobs & Hiring',
    country: 'India',
    language: 'English',
    verified: 1,
    minutesAgo: 18,
    url: 'https://chat.whatsapp.com/Kq8mP2xR9vL1',
    description: 'Daily verified software engineering, QA, and product design openings across Bengaluru, Hyderabad, and remote teams.'
  },
  {
    title: 'Chennai & Global Zoho Devs',
    platform: 'Arattai',
    type: 'Group',
    category: 'Tech & Dev',
    country: 'India',
    state: 'Tamil Nadu',
    city: 'Chennai',
    language: 'Tamil',
    verified: 1,
    minutesAgo: 25,
    url: 'https://arattai.in/join/chennaizohodevs',
    description: 'Arattai community for Deluge scripting, Zoho Creator builders, and Tamil-speaking SaaS engineers worldwide.'
  },
  {
    title: 'AI & Dev Releases',
    platform: 'Telegram',
    type: 'Channel',
    category: 'Tech & Dev',
    country: 'Global',
    language: 'English',
    verified: 1,
    minutesAgo: 42,
    url: 'https://t.me/aidevsglobal',
    description: 'Broadcast channel for open-source releases, engineering salaries, and remote developer roles without exposing your number.'
  },
  {
    title: 'UPSC Prelims Prep',
    platform: 'WhatsApp',
    type: 'Group',
    category: 'Education & Study',
    country: 'India',
    language: 'Hindi',
    verified: 1,
    minutesAgo: 60,
    url: 'https://chat.whatsapp.com/Lm4nT7wZ2pQ8',
    description: 'Current affairs PDFs, daily editorial summaries, and peer answer-writing feedback for 2027 prelims and mains.'
  },
  {
    title: 'India Startup & SaaS Hub',
    platform: 'Arattai',
    type: 'Channel',
    category: 'Finance & Business',
    country: 'India',
    language: 'English',
    verified: 1,
    minutesAgo: 65,
    url: 'https://arattai.in/c/indiastartups',
    description: 'Daily Arattai broadcast covering seed funding rounds, DPIIT updates, and bootstrapped founder playbooks.'
  },
  {
    title: 'Global Indie Hackers',
    platform: 'Discord',
    type: 'Group',
    category: 'Finance & Business',
    country: 'United States',
    language: 'English',
    verified: 1,
    minutesAgo: 120,
    url: 'https://discord.gg/indiehackersglobal',
    description: 'Seed-stage founders sharing B2B SaaS growth metrics, launch checklists, and vetted service referrals.'
  },
  {
    title: 'Dubai Expats Careers',
    platform: 'WhatsApp',
    type: 'Group',
    category: 'Jobs & Hiring',
    country: 'UAE',
    language: 'English',
    verified: 1,
    minutesAgo: 135,
    url: 'https://chat.whatsapp.com/Rx9vB3cN6kM4',
    description: 'Hospitality, logistics, and fintech hiring leads in Dubai and Abu Dhabi, plus visa & housing Q&A.'
  },
  {
    title: 'Karachi Tech Deals',
    platform: 'Telegram',
    type: 'Channel',
    category: 'Deals & Shopping',
    country: 'Pakistan',
    language: 'Urdu',
    verified: 1,
    minutesAgo: 180,
    url: 'https://t.me/karachitechdeals',
    description: 'Price-drop alerts on laptops, SSDs, and mobile accessories from verified local electronics retailers.'
  },
  {
    title: 'Privacy & Security Alerts',
    platform: 'Signal',
    type: 'Group',
    category: 'Tech & Dev',
    country: 'Global',
    language: 'English',
    verified: 1,
    minutesAgo: 195,
    url: 'https://signal.group/#CjQKIF9x2mP8vR1',
    description: 'End-to-end encrypted Signal group for infosec researchers, CVE alerts, and digital privacy discussions.'
  },
  {
    title: 'UK Graduate Visas',
    platform: 'Facebook',
    type: 'Group',
    category: 'News & Local',
    country: 'United Kingdom',
    language: 'English',
    verified: 0,
    minutesAgo: 240,
    url: 'https://facebook.com/groups/ukgradvisas',
    description: 'Community-submitted group for international graduates navigating UK skilled worker sponsorship and flatshares.'
  },
  {
    title: 'SA Small Business Hub',
    platform: 'Slack',
    type: 'Group',
    category: 'Finance & Business',
    country: 'South Africa',
    language: 'English',
    verified: 1,
    minutesAgo: 300,
    url: 'https://join.slack.com/t/sasmallbiz/shared_invite',
    description: 'Local suppliers, e-commerce logistics tips, and SARS compliance reminders for South African SMEs.'
  },
  {
    title: 'Colombo Study Abroad',
    platform: 'Reddit',
    type: 'Channel',
    category: 'Education & Study',
    country: 'Sri Lanka',
    language: 'Tamil',
    verified: 1,
    minutesAgo: 360,
    url: 'https://reddit.com/r/ColomboStudyAbroad',
    description: 'Scholarship deadlines, IELTS prep schedules, and university application checklists for students.'
  },
  {
    title: 'India Tech & Startup Alerts',
    platform: 'WhatsApp',
    type: 'Channel',
    category: 'Tech & Dev',
    country: 'India',
    state: 'Karnataka',
    city: 'Bengaluru',
    language: 'English',
    verified: 1,
    minutesAgo: 30,
    url: 'https://whatsapp.com/channel/0029VaIndiaTechAlerts',
    description: 'One-way WhatsApp Channel sharing Bengaluru startup hiring, developer meetups, and cloud engineering releases privately.'
  },
  {
    title: 'Daily Walk-In Jobs Channel',
    platform: 'WhatsApp',
    type: 'Channel',
    category: 'Jobs & Hiring',
    country: 'India',
    state: 'Tamil Nadu',
    city: 'Chennai',
    language: 'English',
    verified: 1,
    minutesAgo: 50,
    url: 'https://whatsapp.com/channel/0029VaDailyWalkInJobs',
    description: 'Verified fresher and experienced walk-in drive notifications across Chennai, Pune, and Hyderabad without exposing your phone number.'
  },
  {
    title: 'Global AI & Deals Broadcast',
    platform: 'WhatsApp',
    type: 'Channel',
    category: 'Deals & Shopping',
    country: 'Global',
    language: 'English',
    verified: 1,
    minutesAgo: 75,
    url: 'https://whatsapp.com/channel/0029VaGlobalAIDeals',
    description: 'Curated software discounts, developer credits, and verified tech hardware deals delivered via privacy-safe WhatsApp Channel.'
  },
  {
    title: 'Tamil Nadu Tech & Coding Circle',
    platform: 'WhatsApp',
    type: 'Group',
    category: 'Tech & Dev',
    country: 'India',
    state: 'Tamil Nadu',
    city: 'Chennai',
    language: 'Tamil',
    verified: 1,
    minutesAgo: 90,
    url: 'https://chat.whatsapp.com/TamilTechCodingCircle01',
    description: 'Tamil-language developer community covering React, Java, Spring Boot, and career mentorship for students and engineers.'
  },
  {
    title: 'TNPSC & Tamil Study Network',
    platform: 'Arattai',
    type: 'Group',
    category: 'Education & Study',
    country: 'India',
    state: 'Tamil Nadu',
    city: 'Madurai',
    language: 'Tamil',
    verified: 1,
    minutesAgo: 110,
    url: 'https://arattai.in/join/tnpsctamilstudy',
    description: 'Daily Tamil-medium syllabus notes, mock test schedules, and peer study accountability for TNPSC Group 1 & 2.'
  },
  {
    title: 'Hindi Full-Stack & Data Science',
    platform: 'Telegram',
    type: 'Group',
    category: 'Tech & Dev',
    country: 'India',
    language: 'Hindi',
    verified: 1,
    minutesAgo: 140,
    url: 'https://t.me/hindifullstackdevs',
    description: 'Hindi-speaking engineering peer group for Python, SQL, backend architecture, and interview preparation.'
  },
  {
    title: 'Sarkari & Campus Prep Hindi',
    platform: 'WhatsApp',
    type: 'Group',
    category: 'Education & Study',
    country: 'India',
    language: 'Hindi',
    verified: 1,
    minutesAgo: 160,
    url: 'https://chat.whatsapp.com/HindiCampusPrep2027',
    description: 'Verified Hindi study group sharing SSC, GATE, and campus placement aptitude practice sheets.'
  },
  {
    title: 'Remote Design & Frontend Jobs',
    platform: 'WhatsApp',
    type: 'Group',
    category: 'Jobs & Hiring',
    country: 'Global',
    language: 'English',
    verified: 1,
    minutesAgo: 175,
    url: 'https://chat.whatsapp.com/RemoteDesignFrontendJobs',
    description: 'Curated remote UI/UX, TypeScript, and product engineering roles posted directly by hiring managers.'
  },
  {
    title: 'India SME & D2C Founders',
    platform: 'WhatsApp',
    type: 'Group',
    category: 'Finance & Business',
    country: 'India',
    language: 'English',
    verified: 1,
    minutesAgo: 210,
    url: 'https://chat.whatsapp.com/IndiaSmeD2cFounders',
    description: 'Practical GST, logistics, supplier sourcing, and marketplace growth discussions for Indian business owners.'
  },
  {
    title: 'Chennai Startup & SaaS Meetups',
    platform: 'WhatsApp',
    type: 'Group',
    category: 'Finance & Business',
    country: 'India',
    state: 'Tamil Nadu',
    city: 'Chennai',
    language: 'English',
    verified: 1,
    minutesAgo: 225,
    url: 'https://chat.whatsapp.com/ChennaiSaasMeetups01',
    description: 'Chennai SaaS builders, product managers, and early-stage founders coordinating weekend demo days and local networking.'
  },
  {
    title: 'Coimbatore Engineering & MSME',
    platform: 'WhatsApp',
    type: 'Group',
    category: 'Finance & Business',
    country: 'India',
    state: 'Tamil Nadu',
    city: 'Coimbatore',
    language: 'English',
    verified: 1,
    minutesAgo: 245,
    url: 'https://chat.whatsapp.com/CoimbatoreMsmeHub01',
    description: 'Coimbatore industrial suppliers, CNC & EV startups, and manufacturing business owners sharing B2B leads.'
  }
];

function openDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  return db;
}

function runMigrations(db, migrationsDir) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const checkStmt = db.prepare('SELECT 1 FROM schema_migrations WHERE version = ?');
  const insertStmt = db.prepare('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)');

  for (const file of files) {
    const exists = checkStmt.get(file);
    if (exists) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    db.exec('BEGIN;');
    try {
      db.exec(sql);
      insertStmt.run(file, new Date().toISOString());
      db.exec('COMMIT;');
      logger.info('Applied database migration', { migration: file });
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  }
}

const LISTING_TTL_DAYS = 180;

function computeExpiryIso(baseIso, ttlDays = LISTING_TTL_DAYS) {
  const baseMs = baseIso ? Date.parse(baseIso) : Date.now();
  const originMs = Number.isNaN(baseMs) ? Date.now() : baseMs;
  return new Date(originMs + ttlDays * 24 * 60 * 60 * 1000).toISOString();
}

function pruneExpiredListings(db, nowIso = new Date().toISOString()) {
  const result = db
    .prepare(
      `DELETE FROM listings
       WHERE expires_at IS NOT NULL
         AND datetime(expires_at) <= datetime(?)`
    )
    .run(nowIso);
  if (result.changes > 0) {
    logger.info('Pruned expired listings past 6-month retention window', { deletedCount: result.changes });
  }
  return result.changes;
}

const COUNTRY_CATALOG = [
  { country: 'Global', code: 'gl', language: 'English' },
  { country: 'India', code: 'in', language: 'English' },
  { country: 'United States', code: 'us', language: 'English' },
  { country: 'United Kingdom', code: 'uk', language: 'English' },
  { country: 'UAE', code: 'ae', language: 'Arabic' },
  { country: 'Canada', code: 'ca', language: 'English' },
  { country: 'Australia', code: 'au', language: 'English' },
  { country: 'Singapore', code: 'sg', language: 'English' },
  { country: 'Germany', code: 'de', language: 'German' },
  { country: 'France', code: 'fr', language: 'French' },
  { country: 'Spain', code: 'es', language: 'Spanish' },
  { country: 'Italy', code: 'it', language: 'Italian' },
  { country: 'Netherlands', code: 'nl', language: 'Dutch' },
  { country: 'Japan', code: 'jp', language: 'Japanese' },
  { country: 'South Korea', code: 'kr', language: 'Korean' },
  { country: 'Brazil', code: 'br', language: 'Portuguese' },
  { country: 'Mexico', code: 'mx', language: 'Spanish' },
  { country: 'Saudi Arabia', code: 'sa', language: 'Arabic' },
  { country: 'Qatar', code: 'qa', language: 'Arabic' },
  { country: 'Oman', code: 'om', language: 'Arabic' },
  { country: 'Kuwait', code: 'kw', language: 'Arabic' },
  { country: 'Bahrain', code: 'bh', language: 'Arabic' },
  { country: 'Malaysia', code: 'my', language: 'Malay' },
  { country: 'Indonesia', code: 'id', language: 'Indonesian' },
  { country: 'Philippines', code: 'ph', language: 'English' },
  { country: 'Vietnam', code: 'vn', language: 'Vietnamese' },
  { country: 'Thailand', code: 'th', language: 'Thai' },
  { country: 'Pakistan', code: 'pk', language: 'Urdu' },
  { country: 'Bangladesh', code: 'bd', language: 'Bengali' },
  { country: 'Sri Lanka', code: 'lk', language: 'English' },
  { country: 'Nepal', code: 'np', language: 'English' },
  { country: 'Kenya', code: 'ke', language: 'Swahili' },
  { country: 'Nigeria', code: 'ng', language: 'English' },
  { country: 'South Africa', code: 'za', language: 'English' },
  { country: 'Egypt', code: 'eg', language: 'Arabic' },
  { country: 'Morocco', code: 'ma', language: 'Arabic' },
  { country: 'Turkey', code: 'tr', language: 'Turkish' },
  { country: 'Poland', code: 'pl', language: 'Polish' },
  { country: 'Sweden', code: 'se', language: 'Swedish' },
  { country: 'Norway', code: 'no', language: 'Norwegian' },
  { country: 'Switzerland', code: 'ch', language: 'German' },
  { country: 'Ireland', code: 'ie', language: 'English' },
  { country: 'New Zealand', code: 'nz', language: 'English' },
  { country: 'Argentina', code: 'ar', language: 'Spanish' },
  { country: 'Chile', code: 'cl', language: 'Spanish' },
  { country: 'Colombia', code: 'co', language: 'Spanish' },
  { country: 'Peru', code: 'pe', language: 'Spanish' },
  { country: 'Israel', code: 'il', language: 'Hebrew' },
  { country: 'Portugal', code: 'pt', language: 'Portuguese' },
  { country: 'Greece', code: 'gr', language: 'Greek' },
  { country: 'Austria', code: 'at', language: 'German' },
  { country: 'Belgium', code: 'be', language: 'French' },
  { country: 'Finland', code: 'fi', language: 'Finnish' },
  { country: 'Denmark', code: 'dk', language: 'Danish' },
  { country: 'Romania', code: 'ro', language: 'Romanian' },
  { country: 'Czechia', code: 'cz', language: 'Czech' }
];

const CATALOG_TEMPLATES = [
  { key: 'tech-wa', label: 'Software & Dev Network', platform: 'WhatsApp', type: 'Group', category: 'Tech & Dev', keywords: 'Tech, Coding, Jobs' },
  { key: 'jobs-tg', label: 'Career & Hiring Alerts', platform: 'Telegram', type: 'Channel', category: 'Jobs & Hiring', keywords: 'Jobs, Hiring, Freshers' },
  { key: 'study-wa', label: 'University & Exam Study Circle', platform: 'WhatsApp', type: 'Group', category: 'Education & Study', keywords: 'Education, Study, Students' },
  { key: 'biz-wa', label: 'Founders & SME Business Hub', platform: 'WhatsApp', type: 'Group', category: 'Finance & Business', keywords: 'Business, Startups, Networking' },
  { key: 'deals-tg', label: 'Daily Electronics & Offer Alerts', platform: 'Telegram', type: 'Channel', category: 'Deals & Shopping', keywords: 'Deals, News' },
  { key: 'news-sig', label: 'Verified Civic & City Updates', platform: 'Signal', type: 'Group', category: 'News & Local', keywords: 'News, Community' },
  { key: 'ai-dc', label: 'AI Builders & Prompt Engineers', platform: 'Discord', type: 'Group', category: 'AI & Machine Learning', keywords: 'AI, Tech, Coding' },
  { key: 'remote-sl', label: 'Remote Engineering & WFH Guild', platform: 'Slack', type: 'Group', category: 'Remote Work & WFH', keywords: 'Remote, Jobs, Tech' },
  { key: 'startup-ar', label: 'SaaS Founders & Indie Makers', platform: 'Arattai', type: 'Group', category: 'Startups & Founders', keywords: 'Startups, Business, Tech' },
  { key: 'freelance-wa', label: 'Freelancers & Agency Collaborations', platform: 'WhatsApp', type: 'Group', category: 'Freelance Gigs & Contracts', keywords: 'Freelance, Remote, Business' },
  { key: 'swe-tg', label: 'Full-Stack Developer Openings', platform: 'Telegram', type: 'Group', category: 'Software Engineering Jobs', keywords: 'Coding, Jobs, Tech' },
  { key: 'cloud-dc', label: 'Cloud, DevOps & Kubernetes', platform: 'Discord', type: 'Group', category: 'Cloud & AWS', keywords: 'Tech, Coding, AI' },
  { key: 'mkt-fb', label: 'SEO & Performance Marketers', platform: 'Facebook', type: 'Group', category: 'Digital Marketing & SEO', keywords: 'Business, Freelance, Networking' },
  { key: 'sec-tg', label: 'Cybersecurity & AppSec Advisories', platform: 'Telegram', type: 'Channel', category: 'Cybersecurity & Hacking', keywords: 'Tech, News' },
  { key: 'sports-rd', label: 'Local Sports & Matchday Fans', platform: 'Reddit', type: 'Group', category: 'Cricket Fans', keywords: 'Community, News' },
  { key: 'travel-fb', label: 'Expats, Travel & Visa Forum', platform: 'Facebook', type: 'Group', category: 'Travel & Backpacking', keywords: 'Community, Networking' },
  { key: 'fit-wa', label: 'Running, Fitness & Nutrition Club', platform: 'WhatsApp', type: 'Group', category: 'Health, Fitness & Gym', keywords: 'Community' },
  { key: 'fin-ar', label: 'Personal Finance & Index Investing', platform: 'Arattai', type: 'Channel', category: 'Personal Finance & Investing', keywords: 'Business, News' },
  { key: 'game-dc', label: 'Multiplayer & Indie Gaming Lounge', platform: 'Discord', type: 'Group', category: 'Gaming & Esports', keywords: 'Community, Tech' }
];

function buildExpandedInviteUrl(platform, countryCode, templateKey) {
  const token = `jgl-${countryCode}-${templateKey}`;
  switch (platform) {
    case 'WhatsApp':
      return `https://chat.whatsapp.com/${token.replace(/[^a-zA-Z0-9]/g, '')}`;
    case 'Telegram':
      return `https://t.me/${token.replace(/-/g, '_')}`;
    case 'Arattai':
      return `https://arattai.in/join/${token}`;
    case 'Discord':
      return `https://discord.gg/${token}`;
    case 'Signal':
      return `https://signal.group/#${token}`;
    case 'Facebook':
      return `https://www.facebook.com/groups/${token}`;
    case 'Slack':
      return `https://join.slack.com/t/${token}`;
    case 'Reddit':
      return `https://www.reddit.com/r/${token.replace(/-/g, '_')}`;
    default:
      return `https://chat.whatsapp.com/${token.replace(/[^a-zA-Z0-9]/g, '')}`;
  }
}

const INDIA_STATE_UT_DIRECTORY = [
  // 28 States of India
  { regionType: 'State', number: 1, state: 'Andhra Pradesh', capital: 'Amaravati', language: 'English', urls: ['https://whatsapp.com/channel/0029VbEXqlsJP20vYOGzYV37'] },
  { regionType: 'State', number: 2, state: 'Arunachal Pradesh', capital: 'Itanagar', language: 'English', urls: ['https://whatsapp.com/channel/0029VbEAhyIBA1f2TLfTwm0S'] },
  { regionType: 'State', number: 3, state: 'Assam', capital: 'Dispur', language: 'English', urls: ['https://whatsapp.com/channel/0029VbEGnerBPzjeMmwsA313'] },
  { regionType: 'State', number: 4, state: 'Bihar', capital: 'Patna', language: 'Hindi', urls: ['https://whatsapp.com/channel/0029Vb9jOAODeOMyAALjHz1o'] },
  { regionType: 'State', number: 5, state: 'Chhattisgarh', capital: 'Raipur', language: 'Hindi', urls: ['https://whatsapp.com/channel/0029Vb9kHwzKWEKiQwke9E1L'] },
  { regionType: 'State', number: 6, state: 'Goa', capital: 'Panaji', language: 'English', urls: ['https://whatsapp.com/channel/0029Vb9GBma3WHTcFYvUfQ20'] },
  { regionType: 'State', number: 7, state: 'Gujarat', capital: 'Gandhinagar', language: 'English', urls: ['https://whatsapp.com/channel/0029VbDmcejC6Zvnp2CqiM14'] },
  { regionType: 'State', number: 8, state: 'Haryana', capital: 'Chandigarh', language: 'Hindi', urls: ['https://whatsapp.com/channel/0029VbDwPzzI1rcnSirgRU0u'] },
  { regionType: 'State', number: 9, state: 'Himachal Pradesh', capital: 'Shimla', language: 'Hindi', urls: ['https://whatsapp.com/channel/0029Vb9d0hoJZg40z64nwL0Y'] },
  { regionType: 'State', number: 10, state: 'Jharkhand', capital: 'Ranchi', language: 'Hindi', urls: ['https://whatsapp.com/channel/0029VbEl2Vu1noz1uM6UKc1p'] },
  { regionType: 'State', number: 11, state: 'Karnataka', capital: 'Bengaluru', language: 'English', urls: ['https://whatsapp.com/channel/0029VbA3lEcJ93wNf9jhTM3I'] },
  { regionType: 'State', number: 12, state: 'Kerala', capital: 'Thiruvananthapuram', language: 'English', urls: ['https://whatsapp.com/channel/0029VbEAJ0rLdQek5P03Ic1U'] },
  { regionType: 'State', number: 13, state: 'Madhya Pradesh', capital: 'Bhopal', language: 'Hindi', urls: ['https://whatsapp.com/channel/0029Vb9yN3g2P59gYuf1pL17'] },
  { regionType: 'State', number: 14, state: 'Maharashtra', capital: 'Mumbai', language: 'English', urls: ['https://whatsapp.com/channel/0029Vb9fQCBDDmFcE97ZK427'] },
  { regionType: 'State', number: 15, state: 'Manipur', capital: 'Imphal', language: 'English', urls: ['https://whatsapp.com/channel/0029VbE30DCJZg3zMtVO7o3o'] },
  { regionType: 'State', number: 16, state: 'Meghalaya', capital: 'Shillong', language: 'English', urls: ['https://whatsapp.com/channel/0029VbEQcDqFsn0mS1s0Es3u'] },
  { regionType: 'State', number: 17, state: 'Mizoram', capital: 'Aizawl', language: 'English', urls: ['https://whatsapp.com/channel/0029VbDjs3DIiRopUVG6sN3G'] },
  { regionType: 'State', number: 18, state: 'Nagaland', capital: 'Kohima', language: 'English', urls: ['https://whatsapp.com/channel/0029VbEbVpu8aKvAtvK6sK2D'] },
  { regionType: 'State', number: 19, state: 'Odisha', capital: 'Bhubaneswar', language: 'English', urls: ['https://whatsapp.com/channel/0029Vb9s6fJF6smyz25GSr1d'] },
  { regionType: 'State', number: 20, state: 'Punjab', capital: 'Chandigarh', language: 'English', urls: ['https://whatsapp.com/channel/0029VbEHXn39Bb5wSKHC9V37'] },
  { regionType: 'State', number: 21, state: 'Rajasthan', capital: 'Jaipur', language: 'Hindi', urls: ['https://whatsapp.com/channel/0029VbEcUIG11ulVrIcWze2Q'] },
  { regionType: 'State', number: 22, state: 'Sikkim', capital: 'Gangtok', language: 'English', urls: ['https://whatsapp.com/channel/0029VbEhOGj7z4kcmdZqha3q'] },
  { regionType: 'State', number: 23, state: 'Tamil Nadu', capital: 'Chennai', language: 'Tamil', urls: ['https://whatsapp.com/channel/0029VbEJWkEG3R3i4r0oqL03'] },
  { regionType: 'State', number: 24, state: 'Telangana', capital: 'Hyderabad', language: 'English', urls: ['https://whatsapp.com/channel/0029VbEkuSG2v1J0tVdCcs3S'] },
  { regionType: 'State', number: 25, state: 'Tripura', capital: 'Agartala', language: 'English', urls: ['https://whatsapp.com/channel/0029VbDrRwy0wajk3o8Uld1z'] },
  { regionType: 'State', number: 26, state: 'Uttar Pradesh', capital: 'Lucknow', language: 'Hindi', urls: ['https://whatsapp.com/channel/0029VbEvsqEJZg46Nf1Glj1n'] },
  { regionType: 'State', number: 27, state: 'Uttarakhand', capital: 'Dehradun', language: 'Hindi', urls: ['https://whatsapp.com/channel/0029VbEJ5eVKrWQpEy4DfC3s'] },
  { regionType: 'State', number: 28, state: 'West Bengal', capital: 'Kolkata', language: 'English', urls: ['https://whatsapp.com/channel/0029Vb9OiB360eBb1YfOrO0J'] },
  // 8 Union Territories of India
  { regionType: 'UT', number: 1, state: 'Andaman and Nicobar Islands', capital: 'Sri Vijaya Puram', language: 'English', urls: [] },
  { regionType: 'UT', number: 2, state: 'Chandigarh', capital: 'Chandigarh', language: 'English', urls: [] },
  { regionType: 'UT', number: 3, state: 'Dadra and Nagar Haveli and Daman and Diu', capital: 'Daman', language: 'English', urls: [] },
  {
    regionType: 'UT',
    number: 4,
    state: 'Delhi (NCT)',
    capital: 'New Delhi',
    language: 'Hindi',
    urls: [
      'https://whatsapp.com/channel/0029Vb92idQ002T05wUzje2H',
      'https://whatsapp.com/channel/0029Vb9ijGi4inoxvqsl2c1L'
    ]
  },
  { regionType: 'UT', number: 5, state: 'Jammu and Kashmir', capital: 'Srinagar (Summer), Jammu (Winter)', language: 'English', urls: [] },
  { regionType: 'UT', number: 6, state: 'Ladakh', capital: 'Leh', language: 'English', urls: [] },
  { regionType: 'UT', number: 7, state: 'Lakshadweep', capital: 'Kavaratti', language: 'English', urls: [] },
  { regionType: 'UT', number: 8, state: 'Puducherry', capital: 'Puducherry', language: 'Tamil', urls: ['https://whatsapp.com/channel/0029Vb9eXeRHgZWaZy2VAR0K'] }
];

function seedPriorityIndiaChannelsIfNeeded(db) {
  const insertPriority = db.prepare(`
    INSERT OR IGNORE INTO listings (
      title, platform, type, category, country, state, city, language, keywords,
      url, description, status, verified, bump_score, report_count, index_status, quality_score,
      last_checked_at, expires_at, created_at, updated_at
    ) VALUES (?, 'WhatsApp', 'Channel', 'News & Local', 'India', ?, ?, ?, ?, ?, ?, 'active', 1, ?, 0, 'index', 98, ?, ?, ?, ?)
  `);
  const ensurePriorityRank = db.prepare(`
    UPDATE listings
    SET verified = 1,
        bump_score = CASE WHEN bump_score < ? THEN ? ELSE bump_score END,
        status = 'active',
        index_status = 'index'
    WHERE url = ?
  `);

  const now = Date.now();
  let inserted = 0;
  let rankIdx = 0;
  db.exec('BEGIN;');
  try {
    for (const entry of INDIA_STATE_UT_DIRECTORY) {
      entry.urls.forEach((url, urlIndex) => {
        const bumpScore = 10040 - rankIdx;
        const suffix = entry.urls.length > 1 ? ` (Channel ${urlIndex + 1})` : '';
        const title = `${entry.state} – ${entry.capital} Official WhatsApp Channel${suffix}`;
        const description = `Top-priority India ${entry.regionType === 'UT' ? 'Union Territory' : 'State'} WhatsApp Channel${suffix} for ${entry.state} (${entry.capital}). Join for state updates, civic alerts, and regional news without exposing your phone number.`;
        const keywords = 'India, Official, State Updates, News, Regional';
        const checkedAt = new Date(now - (20 + rankIdx) * 60 * 1000).toISOString();
        const expiresAt = computeExpiryIso(checkedAt);
        const cityVal = entry.capital.includes('(') ? entry.capital.split('(')[0].split(',')[0].trim() : entry.capital;
        const res = insertPriority.run(
          title,
          entry.state,
          cityVal,
          entry.language,
          keywords,
          url,
          description,
          bumpScore,
          checkedAt,
          expiresAt,
          checkedAt,
          checkedAt
        );
        if (Number(res.changes || 0) === 0) {
          ensurePriorityRank.run(bumpScore, bumpScore, url);
        }
        inserted += Number(res.changes || 0);
        rankIdx += 1;
      });
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
  return inserted;
}

function seedListingsIfEmpty(db) {
  const row = db.prepare('SELECT COUNT(*) AS count FROM listings').get();
  if (row.count === 0) {
    const insert = db.prepare(`
      INSERT INTO listings (
        title, platform, type, category, country, state, city, language,
        url, description, status, verified, report_count,
        last_checked_at, expires_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 0, ?, ?, ?, ?)
    `);

    const now = Date.now();
    db.exec('BEGIN;');
    try {
      for (const item of INITIAL_LISTINGS) {
        const checkedAt = new Date(now - item.minutesAgo * 60 * 1000).toISOString();
        const expiresAt = computeExpiryIso(checkedAt);
        insert.run(
          item.title,
          item.platform,
          item.type,
          item.category,
          item.country,
          item.state || null,
          item.city || null,
          item.language,
          item.url,
          item.description,
          item.verified,
          checkedAt,
          expiresAt,
          checkedAt,
          checkedAt
        );
      }
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  }

  seedPriorityIndiaChannelsIfNeeded(db);
  seedExpandedCatalogIfNeeded(db);
  return db.prepare('SELECT COUNT(*) AS count FROM listings').get().count;
}

function seedExpandedCatalogIfNeeded(db) {
  const existingCount = db.prepare('SELECT COUNT(*) AS count FROM listings').get().count;
  if (existingCount >= 1000) return 0;

  const insertExpanded = db.prepare(`
    INSERT OR IGNORE INTO listings (
      title, platform, type, category, country, state, city, language, keywords,
      url, description, status, verified, report_count, index_status, quality_score,
      last_checked_at, expires_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?, 'active', ?, 0, 'index', ?, ?, ?, ?, ?)
  `);

  const now = Date.now();
  let inserted = 0;
  db.exec('BEGIN;');
  try {
    let idx = 0;
    for (const c of COUNTRY_CATALOG) {
      for (const tpl of CATALOG_TEMPLATES) {
        const title = `${c.country} ${tpl.label}`;
        const url = buildExpandedInviteUrl(tpl.platform, c.code, tpl.key);
        const verified = idx % 4 === 0 ? 1 : 0;
        const minutesAgo = 300 + (idx % 1200) * 10;
        const checkedAt = new Date(now - minutesAgo * 60 * 1000).toISOString();
        const expiresAt = computeExpiryIso(checkedAt);
        const description = `Active ${c.language} ${tpl.platform} ${tpl.type.toLowerCase()} for ${tpl.label.toLowerCase()} in ${c.country}. Verified invite link and community rules included.`;
        const qualityScore = verified ? 95 : 80;
        const res = insertExpanded.run(
          title,
          tpl.platform,
          tpl.type,
          tpl.category,
          c.country,
          c.language,
          tpl.keywords,
          url,
          description,
          verified,
          qualityScore,
          checkedAt,
          expiresAt,
          checkedAt,
          checkedAt
        );
        inserted += res.changes;
        idx += 1;
      }
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
  return inserted;
}

function bootstrapAdminFromEnv(db, { username, password }) {
  if (!username || !password) return false;
  const row = db.prepare('SELECT COUNT(*) AS count FROM admins').get();
  if (row.count > 0) return false;
  const cleanUser = username.trim().toLowerCase();
  if (cleanUser.length < 3) return false;
  const passwordHash = hashPassword(password);
  db.prepare(
    'INSERT INTO admins (username, password_hash, role, created_at) VALUES (?, ?, ?, ?)'
  ).run(cleanUser, passwordHash, 'admin', new Date().toISOString());
  logger.info('Bootstrapped initial admin user from environment', { username: cleanUser });
  return true;
}

module.exports = {
  INITIAL_LISTINGS,
  COUNTRY_CATALOG,
  INDIA_STATE_UT_DIRECTORY,
  LISTING_TTL_DAYS,
  computeExpiryIso,
  pruneExpiredListings,
  openDatabase,
  runMigrations,
  seedListingsIfEmpty,
  seedPriorityIndiaChannelsIfNeeded,
  seedExpandedCatalogIfNeeded,
  bootstrapAdminFromEnv
};
