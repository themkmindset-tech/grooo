(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.JGLCatalog = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const COUNTRIES = [
    'Global',
    'Afghanistan',
    'Albania',
    'Algeria',
    'Andorra',
    'Angola',
    'Antigua and Barbuda',
    'Argentina',
    'Armenia',
    'Australia',
    'Austria',
    'Azerbaijan',
    'Bahamas',
    'Bahrain',
    'Bangladesh',
    'Barbados',
    'Belarus',
    'Belgium',
    'Belize',
    'Benin',
    'Bhutan',
    'Bolivia',
    'Bosnia and Herzegovina',
    'Botswana',
    'Brazil',
    'Brunei',
    'Bulgaria',
    'Burkina Faso',
    'Burundi',
    'Cabo Verde',
    'Cambodia',
    'Cameroon',
    'Canada',
    'Central African Republic',
    'Chad',
    'Chile',
    'China',
    'Colombia',
    'Comoros',
    'Congo',
    'Costa Rica',
    "Cote d'Ivoire",
    'Croatia',
    'Cuba',
    'Cyprus',
    'Czechia',
    'Democratic Republic of the Congo',
    'Denmark',
    'Djibouti',
    'Dominica',
    'Dominican Republic',
    'Ecuador',
    'Egypt',
    'El Salvador',
    'Equatorial Guinea',
    'Eritrea',
    'Estonia',
    'Eswatini',
    'Ethiopia',
    'Fiji',
    'Finland',
    'France',
    'Gabon',
    'Gambia',
    'Georgia',
    'Germany',
    'Ghana',
    'Greece',
    'Grenada',
    'Guatemala',
    'Guinea',
    'Guinea-Bissau',
    'Guyana',
    'Haiti',
    'Honduras',
    'Hong Kong',
    'Hungary',
    'Iceland',
    'India',
    'Indonesia',
    'Iran',
    'Iraq',
    'Ireland',
    'Israel',
    'Italy',
    'Jamaica',
    'Japan',
    'Jordan',
    'Kazakhstan',
    'Kenya',
    'Kiribati',
    'Kuwait',
    'Kyrgyzstan',
    'Laos',
    'Latvia',
    'Lebanon',
    'Lesotho',
    'Liberia',
    'Libya',
    'Liechtenstein',
    'Lithuania',
    'Luxembourg',
    'Madagascar',
    'Malawi',
    'Malaysia',
    'Maldives',
    'Mali',
    'Malta',
    'Marshall Islands',
    'Mauritania',
    'Mauritius',
    'Mexico',
    'Micronesia',
    'Moldova',
    'Monaco',
    'Mongolia',
    'Montenegro',
    'Morocco',
    'Mozambique',
    'Myanmar',
    'Namibia',
    'Nauru',
    'Nepal',
    'Netherlands',
    'New Zealand',
    'Nicaragua',
    'Niger',
    'Nigeria',
    'North Korea',
    'North Macedonia',
    'Norway',
    'Oman',
    'Pakistan',
    'Palau',
    'Palestine',
    'Panama',
    'Papua New Guinea',
    'Paraguay',
    'Peru',
    'Philippines',
    'Poland',
    'Portugal',
    'Qatar',
    'Romania',
    'Russia',
    'Rwanda',
    'Saint Kitts and Nevis',
    'Saint Lucia',
    'Saint Vincent and the Grenadines',
    'Samoa',
    'San Marino',
    'Sao Tome and Principe',
    'Saudi Arabia',
    'Senegal',
    'Serbia',
    'Seychelles',
    'Sierra Leone',
    'Singapore',
    'Slovakia',
    'Slovenia',
    'Solomon Islands',
    'Somalia',
    'South Africa',
    'South Korea',
    'South Sudan',
    'Spain',
    'Sri Lanka',
    'Sudan',
    'Suriname',
    'Sweden',
    'Switzerland',
    'Syria',
    'Taiwan',
    'Tajikistan',
    'Tanzania',
    'Thailand',
    'Timor-Leste',
    'Togo',
    'Tonga',
    'Trinidad and Tobago',
    'Tunisia',
    'Turkey',
    'Turkmenistan',
    'Tuvalu',
    'Uganda',
    'Ukraine',
    'UAE',
    'United Kingdom',
    'United States',
    'Uruguay',
    'Uzbekistan',
    'Vanuatu',
    'Vatican City',
    'Venezuela',
    'Vietnam',
    'Yemen',
    'Zambia',
    'Zimbabwe'
  ];

  const CATEGORY_GROUPS = [
    {
      label: 'Core Directory Categories',
      items: [
        'Jobs & Hiring',
        'Tech & Dev',
        'Education & Study',
        'Finance & Business',
        'Deals & Shopping',
        'News & Local'
      ]
    },
    {
      label: 'Trending Jobs & Career',
      items: [
        'Government Jobs',
        'IT Jobs for Freshers',
        'Remote Work & WFH',
        'Internships & Campus Hiring',
        'Walk-In Interviews',
        'Software Engineering Jobs',
        'Data Science & Analytics Jobs',
        'QA & Software Testing Jobs',
        'DevOps & Cloud Jobs',
        'Cybersecurity Jobs',
        'UI/UX Design Jobs',
        'Product Management Jobs',
        'Digital Marketing Jobs',
        'Sales & BD Jobs',
        'HR & Recruitment Alerts',
        'Banking & Finance Jobs',
        'Healthcare & Nursing Jobs',
        'Teaching & Faculty Jobs',
        'Mechanical & Civil Jobs',
        'Gulf & Abroad Jobs',
        'Dubai & UAE Careers',
        'Part-Time & Side Income',
        'Resume & Interview Prep',
        'Freelance Gigs & Contracts'
      ]
    },
    {
      label: 'Tech, AI & Software Development',
      items: [
        'Artificial Intelligence & LLMs',
        'Machine Learning & Deep Learning',
        'Prompt Engineering',
        'Python Developers',
        'JavaScript & TypeScript',
        'React & Next.js',
        'Node.js & Backend',
        'Full Stack Web Dev',
        'Java & Spring Boot',
        'Mobile App Development',
        'Flutter & React Native',
        'Android & Kotlin',
        'iOS & Swift',
        'Cloud Computing & AWS',
        'Azure & GCP',
        'Docker & Kubernetes',
        'SQL & Database Engineering',
        'No-Code & Low-Code',
        'Zoho & Deluge Developers',
        'Salesforce & CRM Devs',
        'SAP & ERP Consultants',
        'WordPress & Shopify Devs',
        'Open Source Contributors',
        'Competitive Programming & DSA',
        'Ethical Hacking & InfoSec',
        'Bug Bounty & Pentesting',
        'Hardware, IoT & Robotics',
        'Tech News & AI Tools'
      ]
    },
    {
      label: 'Education, Study & Competitive Exams',
      items: [
        'UPSC Civil Services',
        'TNPSC Exam Preparation',
        'SSC & Railway Exams',
        'Banking Exams (IBPS & SBI)',
        'NEET Medical Prep',
        'JEE Engineering Prep',
        'GATE & PSU Prep',
        'CAT & MBA Entrance',
        'CUET & University Admissions',
        'CBSE & NCERT School Study',
        'Tamil Nadu State Board Study',
        'College Notes & PDFs',
        'Engineering Study Materials',
        'CA, CS & CMA Aspirants',
        'Law & CLAT Preparation',
        'IELTS & TOEFL Prep',
        'GRE & GMAT Study',
        'Study Abroad & Scholarships',
        'English Speaking Practice',
        'Spoken Hindi & Regional Languages',
        'Coding for Beginners',
        'Research & PhD Scholars',
        'Online Courses & Certifications'
      ]
    },
    {
      label: 'Business, Startups & Marketing',
      items: [
        'Startup Founders & Entrepreneurs',
        'SaaS Builders & Indie Hackers',
        'Small Business & MSME Owners',
        'D2C & Ecommerce Brands',
        'Amazon & Flipkart Sellers',
        'Dropshipping & Print on Demand',
        'Import Export & Global Trade',
        'Wholesale & B2B Suppliers',
        'Textile & Garment Business',
        'Manufacturing & Industrial',
        'Digital Marketing & Growth',
        'SEO & GEO Optimization',
        'Google & Meta Ads Experts',
        'Content & Copywriting',
        'Social Media Marketing',
        'Affiliate Marketing',
        'Email Marketing & Funnels',
        'B2B Lead Generation',
        'Agency Owners & Consultants',
        'Franchise & Dealerships',
        'Real Estate & Property',
        'Agriculture & AgriTech'
      ]
    },
    {
      label: 'Finance, Investing & Crypto',
      items: [
        'Stock Market & Equity',
        'Nifty & BankNifty Traders',
        'Options & Intraday Trading',
        'Mutual Funds & SIP',
        'Personal Finance & Budgeting',
        'Credit Cards & Reward Points',
        'Tax, GST & Accounting',
        'Insurance & Wealth Planning',
        'Crypto & Web3 Community',
        'Bitcoin & Altcoins',
        'DeFi & Airdrops',
        'Forex & Commodities',
        'Gold & Silver Rates'
      ]
    },
    {
      label: 'Regional & City Communities',
      items: [
        'India National Communities',
        'Tamil Nadu Communities',
        'Chennai Local & Jobs',
        'Coimbatore Local & Business',
        'Madurai Local Communities',
        'Tiruppur Textile & Jobs',
        'Salem & Erode Communities',
        'Trichy & Thanjavur Groups',
        'Vellore & Hosur Groups',
        'Bengaluru Tech & Jobs',
        'Hyderabad IT & Careers',
        'Mumbai & Pune Communities',
        'Delhi NCR & Noida Groups',
        'Kerala & Malayalam Groups',
        'Karnataka & Kannada Groups',
        'Andhra & Telangana Groups',
        'Maharashtra & Marathi Groups',
        'Gujarat & Gujarati Business',
        'NRI & Indians Abroad',
        'UK, US & Canada Indians'
      ]
    },
    {
      label: 'Entertainment, Gaming & Sports',
      items: [
        'Cricket Fans & Live Scores',
        'IPL & Fantasy Cricket',
        'Football & Premier League',
        'BGMI & PUBG Mobile',
        'Free Fire Gamers',
        'Valorant & PC Esports',
        'PlayStation & Console Gaming',
        'GTA & Open World Gamers',
        'Tamil Movies & Kollywood',
        'Bollywood & Hindi Cinema',
        'Hollywood & Web Series',
        'Anime & Manga Fans',
        'K-Drama & BTS Fans',
        'Music, Lo-Fi & Playlists',
        'Memes, Reels & Comedy',
        'Podcasts & Audiobooks'
      ]
    },
    {
      label: 'Shopping, Travel & Lifestyle',
      items: [
        'Loot Deals & Price Drops',
        'Coupon Codes & Cashback',
        'Mobile & Gadget Deals',
        'Fashion & Lifestyle Deals',
        'Sneakers & Streetwear',
        'Travelers & Backpackers',
        'Solo Travel & Trekking',
        'Bike Riders & Road Trips',
        'Cars, EVs & Automobiles',
        'Fitness, Gym & Bodybuilding',
        'Yoga, Running & Marathon',
        'Diet, Nutrition & Weight Loss',
        'Mental Health & Mindfulness',
        'Cooking, Recipes & Foodies',
        'Home Decor & Gardening',
        'Pet Lovers (Dogs & Cats)',
        'Parenting & Family',
        'Books & Reading Clubs',
        'Motivational & Self Improvement'
      ]
    },
    {
      label: 'Creators, Media & Design',
      items: [
        'YouTubers & Video Creators',
        'Instagram Reels & Growth',
        'Video Editors & Premiere Pro',
        'Graphic Designers & Canva',
        'Figma & Product Designers',
        '3D Art, Blender & Motion',
        'Photography & Lightroom',
        'Wedding & Event Photographers',
        'AI Art & Midjourney Prompts',
        'Writers, Bloggers & Poets',
        'Freelancers & Upwork / Fiverr',
        'NGOs, Volunteering & Charity',
        'Civic Alerts & Weather Updates'
      ]
    },
    {
      label: 'Science, Health & Medical',
      items: [
        'Doctors & Medical Students',
        'MBBS & PG Medical Groups',
        'Pharmacy & Biotech Careers',
        'Physiotherapy & Allied Health',
        'Ayurveda, Homeopathy & Wellness',
        'Space, Astronomy & Physics',
        'Biotech & Life Sciences',
        'Environment & Climate Action'
      ]
    },
    {
      label: 'Languages, Culture & Community',
      items: [
        'Learn Spanish & European Languages',
        'Japanese & JLPT Study',
        'Korean Language Learners',
        'Arabic & Gulf Expats',
        'German & Study in Germany',
        'French & TEF Canada Prep',
        'Classical Music & Carnatic',
        'Guitar, Piano & Musicians',
        'Dance, Theatre & Acting',
        'Poetry, Shayari & Literature',
        'Chess, Sudoku & Puzzle Lovers',
        'Board Games & Tabletop'
      ]
    },
    {
      label: 'Home, Auto & Daily Utilities',
      items: [
        'Electric Vehicles & Scooters',
        'Used Cars & Bike Market',
        'Solar, EV & Green Tech',
        'Smart Home & Gadgets',
        'PC Building & Hardware',
        'Visa, Passport & Immigration',
        'Scholarships & Fellowships',
        'Freelance Content Creators',
        'Dropshippers & Resellers',
        'Local Events & Meetups'
      ]
    }
  ];

  const TRENDING_CATEGORIES = Array.from(
    new Set(CATEGORY_GROUPS.flatMap((group) => group.items))
  );

  const KEYWORD_OPTIONS = [
    'Active Daily',
    'Verified Link',
    'Free Join',
    'No Spam',
    'Daily Updates',
    'Freshers Welcome',
    'Study Notes',
    'Tech & AI',
    'Business Networking',
    'Regional Community'
  ];

  const MAX_KEYWORDS = 10;

  function normalizeKeywords(raw) {
    let list = [];
    if (Array.isArray(raw)) {
      list = raw;
    } else if (typeof raw === 'string') {
      list = raw.split(',');
    }
    const seen = new Set();
    const out = [];
    for (const item of list) {
      const cleaned = String(item ?? '')
        .replace(/[\u0000-\u001F\u007F]/g, ' ')
        .replace(/,/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 40);
      if (cleaned.length < 2) continue;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(cleaned);
      if (out.length >= MAX_KEYWORDS) break;
    }
    return out;
  }

  function populateCountrySelect(selectEl, defaultValue) {
    if (!selectEl) return;
    selectEl.innerHTML = '';
    for (const country of COUNTRIES) {
      const opt = document.createElement('option');
      opt.value = country;
      opt.textContent = country;
      selectEl.appendChild(opt);
    }
    if (defaultValue && COUNTRIES.includes(defaultValue)) {
      selectEl.value = defaultValue;
    }
  }

  function populateCategorySelect(selectEl, defaultValue) {
    if (!selectEl) return;
    selectEl.innerHTML = '';
    for (const group of CATEGORY_GROUPS) {
      const og = document.createElement('optgroup');
      og.label = group.label;
      for (const cat of group.items) {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        og.appendChild(opt);
      }
      selectEl.appendChild(og);
    }
    if (defaultValue && TRENDING_CATEGORIES.includes(defaultValue)) {
      selectEl.value = defaultValue;
    }
  }

  function createKeywordPicker({ containerEl }) {
    let selected = [];
    if (!containerEl) {
      return {
        getKeywords: () => [],
        setKeywords: () => {}
      };
    }

    containerEl.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'flex items-center justify-between gap-2';
    const titleSpan = document.createElement('span');
    titleSpan.className = 'font-label text-label-md text-light-on-surface';
    titleSpan.textContent = 'Keywords (10 options · up to 10 tags)';
    const counterSpan = document.createElement('span');
    counterSpan.className = 'font-mono text-mono-sm text-light-on-surface-variant';
    header.appendChild(titleSpan);
    header.appendChild(counterSpan);

    const presetsWrap = document.createElement('div');
    presetsWrap.className = 'flex flex-wrap gap-1.5';
    presetsWrap.setAttribute('role', 'group');
    presetsWrap.setAttribute('aria-label', '10 suggested keyword options');

    const customRow = document.createElement('div');
    customRow.className = 'flex items-center gap-2';
    const customInput = document.createElement('input');
    customInput.type = 'text';
    customInput.maxLength = 40;
    customInput.placeholder = 'Add custom keyword (max 10)...';
    customInput.className =
      'flex-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm py-1.5 px-2.5 focus:border-light-primary focus:ring-0';
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.textContent = 'Add';
    addBtn.className =
      'px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-md hover:border-light-primary';
    customRow.appendChild(customInput);
    customRow.appendChild(addBtn);

    const selectedWrap = document.createElement('div');
    selectedWrap.className = 'flex flex-wrap gap-1.5 min-h-[24px]';

    containerEl.appendChild(header);
    containerEl.appendChild(presetsWrap);
    containerEl.appendChild(customRow);
    containerEl.appendChild(selectedWrap);

    function render() {
      counterSpan.textContent = `${selected.length}/${MAX_KEYWORDS}`;
      const selectedLower = new Set(selected.map((k) => k.toLowerCase()));

      presetsWrap.innerHTML = '';
      for (const kw of KEYWORD_OPTIONS) {
        const active = selectedLower.has(kw.toLowerCase());
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.kwOption = kw;
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.textContent = active ? `✓ ${kw}` : `+ ${kw}`;
        btn.className = active
          ? 'px-2.5 py-1 rounded-full bg-light-primary text-light-on-primary font-label text-[12px] transition-colors'
          : 'px-2.5 py-1 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:border-light-primary font-label text-[12px] transition-colors';
        btn.addEventListener('click', () => {
          if (active) {
            selected = selected.filter((item) => item.toLowerCase() !== kw.toLowerCase());
          } else if (selected.length < MAX_KEYWORDS) {
            selected = normalizeKeywords([...selected, kw]);
          }
          render();
        });
        presetsWrap.appendChild(btn);
      }

      selectedWrap.innerHTML = '';
      for (const kw of selected) {
        const chip = document.createElement('span');
        chip.className =
          'inline-flex items-center gap-1 px-2 py-0.5 rounded bg-light-secondary-container text-light-on-secondary-container font-mono text-[11px]';
        const label = document.createElement('span');
        label.textContent = `#${kw}`;
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.setAttribute('aria-label', `Remove ${kw}`);
        rm.textContent = '×';
        rm.className = 'font-bold hover:text-light-error';
        rm.addEventListener('click', () => {
          selected = selected.filter((item) => item.toLowerCase() !== kw.toLowerCase());
          render();
        });
        chip.appendChild(label);
        chip.appendChild(rm);
        selectedWrap.appendChild(chip);
      }

      const atLimit = selected.length >= MAX_KEYWORDS;
      customInput.disabled = atLimit;
      addBtn.disabled = atLimit;
    }

    function addCustom() {
      const val = customInput.value.trim();
      if (!val || selected.length >= MAX_KEYWORDS) return;
      selected = normalizeKeywords([...selected, val]);
      customInput.value = '';
      render();
    }

    addBtn.addEventListener('click', addCustom);
    customInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addCustom();
      }
    });

    render();

    return {
      getKeywords: () => selected.slice(),
      setKeywords: (list) => {
        selected = normalizeKeywords(list);
        render();
      }
    };
  }

  function formatPostedWeeksAgo(isoString) {
    const ts = Date.parse(isoString);
    if (Number.isNaN(ts)) return 'Posted 0 weeks ago';
    const diffMs = Math.max(0, Date.now() - ts);
    const weeks = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000));
    return `Posted ${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`;
  }

  const OFFICIAL_CHANNELS = [
    {
      id: 'wa',
      name: 'WhatsApp',
      label: 'WhatsApp · Join Now',
      url: 'https://whatsapp.com/channel/0029VbF6po9J3juskZduJy3X',
      bgClass: 'bg-[#25D366] hover:bg-[#1EB858] text-white',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="w-7 h-7 sm:w-10 sm:h-10" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm5.76 14.01c-.24.68-1.41 1.31-1.95 1.39-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.66 2.06 1.14 1.01 2.1 1.33 2.4 1.48.3.15.47.12.64-.08.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.34.07.12.07.69-.17 1.37Z"/></svg>'
    },
    {
      id: 'tele',
      name: 'Telegram',
      label: 'Telegram · Join Now',
      url: 'https://t.me/joingrouplinks_com',
      bgClass: 'bg-[#229ED9] hover:bg-[#1A8BC2] text-white',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="w-7 h-7 sm:w-10 sm:h-10" fill="currentColor" aria-hidden="true"><path d="M21.94 4.66c.29-1.22-.45-1.71-1.24-1.41L2.95 10.1c-1.21.48-1.19 1.16-.21 1.46l4.55 1.42 10.56-6.66c.5-.3.96-.14.58.19l-8.55 7.72-.33 4.71c.48 0 .69-.22.96-.48l2.31-2.24 4.8 3.55c.88.49 1.52.24 1.74-.82l3.28-14.31Z"/></svg>'
    },
    {
      id: 'arattai',
      name: 'Arattai',
      label: 'Arattai · Join Now',
      url: 'https://aratt.ai/@Joingrouplinks_com',
      bgClass: 'bg-[#EA580C] hover:bg-[#C2410C] text-white',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="w-7 h-7 sm:w-10 sm:h-10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/></svg>'
    }
  ];

  function renderFloatingChannelsDockHtml() {
    const itemsHtml = OFFICIAL_CHANNELS.map(
      (ch) => `
        <a
          href="${ch.url}"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="${ch.label}"
          title="${ch.label}"
          class="group relative inline-flex items-center justify-center w-14 h-14 sm:w-20 sm:h-20 md:w-[88px] md:h-[88px] rounded-full ${ch.bgClass} shadow-lg transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          ${ch.svg}
          <span class="click-hand-blink absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#FACC15] border-2 border-white flex items-center justify-center" aria-hidden="true"></span>
          <span role="tooltip" class="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 absolute right-16 sm:right-24 md:right-[104px] top-1/2 -translate-y-1/2 max-w-[calc(100vw-6.5rem)] whitespace-nowrap px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg bg-[#181D1A] text-white font-label text-xs sm:text-sm font-semibold shadow-xl flex items-center gap-2">
            <span>${ch.label}</span>
            <span class="click-hand-blink text-[#FACC15] text-sm sm:text-base" aria-hidden="true">👆</span>
          </span>
        </a>`
    ).join('');

    return `
  <aside id="floating-social-dock" aria-label="Official channels quick join" class="fixed bottom-3 right-2.5 sm:bottom-6 sm:right-5 z-50 flex flex-col items-end gap-2 sm:gap-2.5">
    <div class="relative px-3.5 py-1.5 sm:px-5 sm:py-2 rounded-full bg-[#181D1A] text-white border-2 border-[#FACC15] shadow-xl flex items-center gap-2">
      <span class="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#22C55E] click-hand-blink" aria-hidden="true"></span>
      <span class="font-label text-xs sm:text-sm font-bold tracking-wide text-[#FEF08A]">Join Now</span>
      <span class="click-hand-blink text-sm sm:text-base" aria-hidden="true">👇</span>
    </div>
    <div class="flex flex-col items-center gap-2.5 sm:gap-3 p-2.5 sm:p-3.5 rounded-2xl sm:rounded-3xl bg-light-surface-container-lowest/95 border border-light-outline-variant shadow-2xl backdrop-blur-sm">
      ${itemsHtml}
    </div>
  </aside>`;
  }

  return {
    COUNTRIES,
    CATEGORY_GROUPS,
    TRENDING_CATEGORIES,
    KEYWORD_OPTIONS,
    MAX_KEYWORDS,
    OFFICIAL_CHANNELS,
    normalizeKeywords,
    formatPostedWeeksAgo,
    renderFloatingChannelsDockHtml,
    populateCountrySelect,
    populateCategorySelect,
    createKeywordPicker
  };
});
