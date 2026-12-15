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

  return {
    COUNTRIES,
    CATEGORY_GROUPS,
    TRENDING_CATEGORIES,
    KEYWORD_OPTIONS,
    MAX_KEYWORDS,
    normalizeKeywords,
    formatPostedWeeksAgo,
    populateCountrySelect,
    populateCategorySelect,
    createKeywordPicker
  };
});
