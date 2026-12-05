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

function seedListingsIfEmpty(db) {
  const row = db.prepare('SELECT COUNT(*) AS count FROM listings').get();
  if (row.count > 0) return 0;

  const insert = db.prepare(`
    INSERT INTO listings (
      title, platform, type, category, country, state, city, language,
      url, description, status, verified, report_count,
      last_checked_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, 0, ?, ?, ?)
  `);

  const now = Date.now();
  db.exec('BEGIN;');
  try {
    for (const item of INITIAL_LISTINGS) {
      const checkedAt = new Date(now - item.minutesAgo * 60 * 1000).toISOString();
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
        checkedAt,
        checkedAt
      );
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
  return INITIAL_LISTINGS.length;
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
  openDatabase,
  runMigrations,
  seedListingsIfEmpty,
  bootstrapAdminFromEnv
};
