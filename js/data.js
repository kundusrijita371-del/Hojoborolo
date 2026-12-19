/* =====================================================================
   THE IMPOSTER — Static Catalog, Archetypes, Chaos Events, Excuses & Demo Data
   ===================================================================== */

window.ImposterApp = window.ImposterApp || {};

(function (App) {
  'use strict';

  const PERSONALITIES = {
    developer: {
      id: 'developer',
      label: 'THE DEVELOPER',
      quote: "I'll handle the entire backend.",
      color: '#52E5FF',
      badge: '⌨️',
      perk: '+15% bug resistance at 3 AM'
    },
    designer: {
      id: 'designer',
      label: 'THE DESIGNER',
      quote: "Guys, the font doesn't match the theme.",
      color: '#A78BFA',
      badge: '🎨',
      perk: 'Can spot 1px misalignment from orbit'
    },
    ghost: {
      id: 'ghost',
      label: 'THE GHOST',
      quote: 'Sorry guys, just saw the messages.',
      color: '#B7FF70',
      badge: '👻',
      perk: 'Vanishes whenever tasks are assigned'
    },
    ceo: {
      id: 'ceo',
      label: 'THE CEO',
      quote: 'We need to work harder, team.',
      color: '#FF5C70',
      badge: '💼',
      perk: 'Schedules meetings instead of pushing commits'
    }
  };

  const AVATARS = [
    { id: 'hoodie-cyan', label: 'Coder Hoodie', accessory: 'headphones', color: '#52E5FF' },
    { id: 'beret-purple', label: 'Design Beret', accessory: 'beret', color: '#A78BFA' },
    { id: 'ghost-green', label: 'Stealth Cap', accessory: 'cap', color: '#B7FF70' },
    { id: 'ceo-red', label: 'Tie & Shades', accessory: 'tie', color: '#FF5C70' },
    { id: 'glasses-amber', label: 'Caffeine Nerd', accessory: 'glasses', color: '#FFD166' },
    { id: 'beanie-pink', label: 'Night Owl', accessory: 'beanie', color: '#FF8AD8' }
  ];

  const DIFFICULTY_POINTS = {
    Easy: 10,
    Medium: 20,
    Hard: 35,
    Boss: 50
  };

  const STATUS_LIST = ['Pending', 'In Progress', 'Submitted', 'Verified', 'Overdue'];

  const STATUS_META = {
    Pending: { color: '#A6A9C8', chip: 'chip-purple' },
    'In Progress': { color: '#52E5FF', chip: 'chip-cyan' },
    Submitted: { color: '#FFD166', chip: 'chip-amber' },
    Verified: { color: '#B7FF70', chip: 'chip-green' },
    Overdue: { color: '#FF5C70', chip: 'chip-red' }
  };

  const PRIORITY_META = {
    Low: { chip: 'chip-green' },
    Medium: { chip: 'chip-cyan' },
    High: { chip: 'chip-amber' },
    Critical: { chip: 'chip-red' }
  };

  const CHAOS_EVENTS = [
    {
      id: 'laptop-update',
      icon: '💻',
      title: 'LAPTOP UPDATE',
      message: 'Your laptop has decided to update. Excellent timing.',
      penalty: '-45 mins productivity',
      minutesDelta: -45,
      xpBonus: 15,
      severity: 'high',
      actions: [
        { label: 'Wait at 99% forever', response: 'Progress moved from 99% to 99.1%. Courageous.' },
        { label: 'Borrow roommate laptop', response: 'Zero dependencies installed. Good luck!' }
      ]
    },
    {
      id: 'internet-betrayal',
      icon: '📡',
      title: 'INTERNET BETRAYAL',
      message: 'Connection lost. Your motivation has also disappeared.',
      penalty: '-30 mins + 120ms regret',
      minutesDelta: -30,
      xpBonus: 15,
      severity: 'high',
      actions: [
        { label: 'Restart router aggressively', response: 'Router blinked orange. It respects nothing.' },
        { label: 'Switch to 1% mobile hotspot', response: 'Git push succeeded at 0.2 KB/s. Heroic!' }
      ]
    },
    {
      id: 'sir-changes',
      icon: '📋',
      title: 'SIR WANTS CHANGES',
      message: 'Congratulations. Your completed project is incomplete again.',
      penalty: '+3 surprise requirements',
      minutesDelta: -90,
      xpBonus: 25,
      severity: 'boss',
      actions: [
        { label: 'Smile and say "Great feedback!"', response: 'Internal screaming reached 104 dB.' },
        { label: 'Ask if it can be Phase 2', response: 'Professor laughed. That means NO.' }
      ]
    },
    {
      id: 'ppt-emergency',
      icon: '📊',
      title: 'PPT EMERGENCY',
      message: 'Submission in 10 minutes. Slides completed: 2/20.',
      penalty: 'Panic level: MAXIMUM',
      minutesDelta: -60,
      xpBonus: 20,
      severity: 'boss',
      actions: [
        { label: 'Spam bullet points & icons', response: 'Slide 14 is literally just a giant rocket emoji.' },
        { label: 'Make the font size 48pt', response: 'Suddenly you have 18 slides. Genius.' }
      ]
    },
    {
      id: 'ghost-member',
      icon: '👻',
      title: 'GHOST MEMBER',
      message: 'One teammate has entered another dimension.',
      penalty: '+1 extra task on the carrier',
      minutesDelta: -50,
      xpBonus: 20,
      severity: 'high',
      actions: [
        { label: 'Send 7th "u there?" text', response: 'Status changed to "Seen 3 days ago".' },
        { label: 'Deploy emergency meme ping', response: 'They reacted with "😂" and vanished again.' }
      ]
    },
    {
      id: 'deadline-boss',
      icon: '👹',
      title: 'DEADLINE BOSS',
      message: 'FINAL BOSS APPROACHING.',
      penalty: 'Lab lights turned crimson',
      minutesDelta: -120,
      xpBonus: 40,
      severity: 'boss',
      isBoss: true,
      actions: [
        { label: 'Drink emergency iced coffee', response: 'Hands shaking. Code somehow compiles!' },
        { label: 'Activate 2AM flow state', response: '300 lines written. Zero comments. Pure legend.' }
      ]
    },
    {
      id: 'merge-conflict',
      icon: '⚔️',
      title: 'MERGE CONFLICT OF DOOM',
      message: 'Someone pushed straight to main with "final_final_v3_REAL".',
      penalty: '-40 mins sanity',
      minutesDelta: -40,
      xpBonus: 20,
      severity: 'high',
      actions: [
        { label: 'Accept Incoming Changes', response: 'Half the CSS vanished. Living dangerously!' },
        { label: 'Accept Current Changes', response: 'Your teammate’s only commit is now gone.' }
      ]
    },
    {
      id: 'lab-ac-freeze',
      icon: '🥶',
      title: 'LAB AC OVERDRIVE',
      message: 'College lab temperature just hit Arctic Tundra.',
      penalty: '-15 WPM typing speed',
      minutesDelta: -15,
      xpBonus: 10,
      severity: 'medium',
      actions: [
        { label: 'Warm hands on laptop exhaust', response: 'Chrome with 48 tabs is now a campfire.' },
        { label: 'Wear two hoodies', response: 'Peak developer form achieved.' }
      ]
    }
  ];

  const EXCUSES = [
    {
      excuse: "I'll do it tonight.",
      response: 'Fun fact: "Tonight" has been officially archived under Mythical Folklore.'
    },
    {
      excuse: "Bro, I'll do it tomorrow.",
      response: 'Breaking news: Tomorrow has been postponed indefinitely.'
    },
    {
      excuse: 'I thought someone else was doing it.',
      response: 'Bold delegation strategy. Telepathy is still in beta, sadly.'
    },
    {
      excuse: 'My laptop was not cooperating.',
      response: 'Even your laptop refused to sign its name on this commit history.'
    },
    {
      excuse: 'Bro, I was about to start.',
      response: 'You have been "about to start" since the syllabus was released.'
    },
    {
      excuse: "I didn't see the messages.",
      response: 'Read receipts filed a defamation lawsuit against your statement.'
    },
    {
      excuse: 'Wait, we had a deadline today?',
      response: 'Your calendar has been crying in the corner for 11 days.'
    },
    {
      excuse: 'Let me fix the navbar color first.',
      response: 'Ah yes, the classic hex-code procrastination protocol.'
    },
    {
      excuse: 'I am doing research in my head.',
      response: 'Incredible. Please push your thoughts to GitHub with a PR.'
    },
    {
      excuse: 'My Wi-Fi only dies during assignments.',
      response: 'Truly remarkable selective bandwidth. Instagram Reels works in 4K though.'
    },
    {
      excuse: 'I forgot to hit save... on all 3 days.',
      response: 'Ctrl+S sends its warmest condolences.'
    },
    {
      excuse: "I'm a big-picture strategist, not a coder.",
      response: 'Translated: "I will read Slide 1 during the viva."'
    }
  ];

  const ACHIEVEMENTS = [
    {
      id: 'one-person-army',
      icon: '🛡️',
      title: 'One-Person Army',
      desc: 'Earn at least 45% of the team’s total verified contribution points.',
      target: '45% share'
    },
    {
      id: 'ceo-nothing',
      icon: '💼',
      title: 'CEO of Doing Nothing',
      desc: 'Hold a leadership vibe while recording 10 or fewer verified points.',
      target: '≤10 verified pts'
    },
    {
      id: 'deadline-escaper',
      icon: '🏃',
      title: 'Professional Deadline Escaper',
      desc: 'Have 2 or more overdue tasks or dodge 2+ chaos events.',
      target: '2+ overdue'
    },
    {
      id: 'silent-deadly',
      icon: '🥷',
      title: 'Silent but Deadly',
      desc: 'Complete & verify at least 2 tasks with minimal excuses logged.',
      target: '2+ verified'
    },
    {
      id: 'ppt-picasso',
      icon: '🎨',
      title: 'PPT Picasso',
      desc: 'Submit a Figma/design link or complete a UI/UX / presentation task.',
      target: '1 design proof'
    },
    {
      id: 'bug-slayer',
      icon: '🐛',
      title: 'Bug Slayer',
      desc: 'Verify a Hard or Boss difficulty technical task.',
      target: 'Hard/Boss task'
    },
    {
      id: 'mvp',
      icon: '👑',
      title: 'Most Valuable Teammate',
      desc: 'Lead the team leaderboard in verified contribution points.',
      target: '#1 Rank'
    },
    {
      id: 'deadline-survivor',
      icon: '⏰',
      title: 'Deadline Survivor',
      desc: 'Verify at least 3 tasks AND survive 3 Chaos Mode events together.',
      target: '3 tasks + 3 chaos'
    }
  ];

  function isoOffset(days, hours) {
    const d = new Date();
    d.setDate(d.getDate() + (days || 0));
    d.setHours(d.getHours() + (hours || 0));
    return d.toISOString();
  }

  function createDemoState() {
    return {
      version: 1,
      settings: {
        muted: false,
        reduceMotion: false,
        caffeine: 68
      },
      actingMemberId: 'maya',
      team: {
        name: 'CTRL+ALT+SURVIVE',
        code: 'IMP-2026',
        xp: 420,
        mostIconicQuote: 'GUYS, DEADLINE EXTENDED?'
      },
      project: {
        name: 'BUILD A COLLEGE EVENT MANAGEMENT WEBSITE',
        description: 'Build a responsive campus event hub with live registrations, schedules, speaker cards, QR pass preview, and a clean admin panel before Friday viva.',
        deadline: isoOffset(3, 14)
      },
      members: [
        {
          id: 'maya',
          name: 'Maya',
          roleTitle: 'Lead Dev',
          personality: 'developer',
          avatar: 'hoodie-cyan',
          color: '#52E5FF',
          status: 'Coding at 200%',
          quote: "I'll handle the entire backend.",
          bio: 'Runs on iced coffee, Stack Overflow, and quiet panic.',
          deskIndex: 0
        },
        {
          id: 'riya',
          name: 'Riya',
          roleTitle: 'UI/UX Architect',
          personality: 'designer',
          avatar: 'beret-purple',
          color: '#A78BFA',
          status: 'Tweaking shadows',
          quote: "Guys, the font doesn't match the theme.",
          bio: 'Replaced Inter with Space Grotesk 14 times this week.',
          deskIndex: 1
        },
        {
          id: 'kabir',
          name: 'Kabir',
          roleTitle: 'Docs & QA',
          personality: 'ghost',
          avatar: 'ghost-green',
          color: '#B7FF70',
          status: 'Last seen: Tuesday',
          quote: 'Sorry guys, just saw the messages.',
          bio: 'Claims notifications are broken only on group chats.',
          deskIndex: 2
        },
        {
          id: 'sam',
          name: 'Sam',
          roleTitle: 'CEO of Tomorrow',
          personality: 'ceo',
          avatar: 'ceo-red',
          color: '#FF5C70',
          status: 'Sending vibes',
          quote: 'We need to work harder, team.',
          bio: 'Opened the GitHub repo once. Left a star. Considered it work.',
          deskIndex: 3
        }
      ],
      tasks: [
        {
          id: 't1',
          title: 'Frontend development',
          description: 'Build responsive event feed, registration modal, countdown banner, and filterable schedule grid.',
          assigneeId: 'maya',
          difficulty: 'Boss',
          priority: 'Critical',
          deadline: isoOffset(1, 6),
          status: 'Verified',
          progress: 100,
          peerConfirmed: true,
          createdAt: isoOffset(-5, 0),
          completedAt: isoOffset(-1, -4)
        },
        {
          id: 't2',
          title: 'Backend API & auth wiring',
          description: 'Implement local REST mock, RSVP storage, duplicate ticket prevention, and admin CRUD endpoints.',
          assigneeId: 'maya',
          difficulty: 'Hard',
          priority: 'High',
          deadline: isoOffset(2, 0),
          status: 'Verified',
          progress: 100,
          peerConfirmed: true,
          createdAt: isoOffset(-4, 0),
          completedAt: isoOffset(0, -10)
        },
        {
          id: 't3',
          title: 'UI/UX design system & Figma',
          description: 'Create dark neon theme tokens, event card components, mobile layouts, and interactive prototype.',
          assigneeId: 'riya',
          difficulty: 'Hard',
          priority: 'High',
          deadline: isoOffset(1, 12),
          status: 'Verified',
          progress: 100,
          peerConfirmed: true,
          createdAt: isoOffset(-5, 2),
          completedAt: isoOffset(-1, -8)
        },
        {
          id: 't4',
          title: 'Pitch deck & presentation PPT',
          description: 'Design 16 clean slides covering architecture, problem statement, user flow, and live demo script.',
          assigneeId: 'riya',
          difficulty: 'Medium',
          priority: 'Medium',
          deadline: isoOffset(2, 18),
          status: 'Submitted',
          progress: 90,
          peerConfirmed: false,
          createdAt: isoOffset(-3, 0),
          completedAt: null
        },
        {
          id: 't5',
          title: 'Research and documentation',
          description: 'Compile survey findings, write README setup instructions, and document ER diagram & user personas.',
          assigneeId: 'kabir',
          difficulty: 'Medium',
          priority: 'Medium',
          deadline: isoOffset(-1, -2),
          status: 'Overdue',
          progress: 35,
          peerConfirmed: false,
          createdAt: isoOffset(-5, 4),
          completedAt: null
        },
        {
          id: 't6',
          title: 'Testing and integration',
          description: 'Execute cross-browser QA checklist, mobile viewport tests, and form validation edge cases.',
          assigneeId: 'kabir',
          difficulty: 'Medium',
          priority: 'High',
          deadline: isoOffset(2, 8),
          status: 'In Progress',
          progress: 45,
          peerConfirmed: false,
          createdAt: isoOffset(-3, 6),
          completedAt: null
        },
        {
          id: 't7',
          title: 'Demo video & voiceover script',
          description: 'Record 90-second screen walkthrough with clear narration and upload submission link.',
          assigneeId: 'sam',
          difficulty: 'Medium',
          priority: 'High',
          deadline: isoOffset(-1, -8),
          status: 'Overdue',
          progress: 10,
          peerConfirmed: false,
          createdAt: isoOffset(-4, 2),
          completedAt: null
        },
        {
          id: 't8',
          title: 'Deploy link & viva Q&A notes',
          description: 'Publish final static bundle, verify QR code links, and prepare likely professor questions.',
          assigneeId: 'sam',
          difficulty: 'Easy',
          priority: 'Medium',
          deadline: isoOffset(3, 2),
          status: 'Pending',
          progress: 5,
          peerConfirmed: false,
          createdAt: isoOffset(-2, 0),
          completedAt: null
        }
      ],
      evidences: [
        {
          id: 'e1',
          taskId: 't1',
          memberId: 'maya',
          type: 'GitHub',
          title: 'PR #14 — Responsive Event Grid & Registration Modal',
          url: 'https://github.com/ctrl-alt-survive/campus-events/pull/14',
          fileName: '',
          previewDataUrl: '',
          notes: 'All 4 breakpoints verified, zero console errors, keyboard accessible modal.',
          status: 'Approved',
          createdAt: isoOffset(-1, -6),
          reviews: [
            {
              reviewerId: 'riya',
              decision: 'Approved',
              comment: 'Clean spacing and smooth hover states! Ship it.',
              at: isoOffset(-1, -4)
            }
          ]
        },
        {
          id: 'e2',
          taskId: 't2',
          memberId: 'maya',
          type: 'GitHub',
          title: 'Commit 8f3a1c — RSVP API & Local Persistence',
          url: 'https://github.com/ctrl-alt-survive/campus-events/commit/8f3a1c',
          fileName: '',
          previewDataUrl: '',
          notes: 'Prevents duplicate RSVPs per student email and handles validation edge cases.',
          status: 'Approved',
          createdAt: isoOffset(0, -12),
          reviews: [
            {
              reviewerId: 'riya',
              decision: 'Approved',
              comment: 'Tested with 15 fake students — works rock solid.',
              at: isoOffset(0, -10)
            }
          ]
        },
        {
          id: 'e3',
          taskId: 't3',
          memberId: 'riya',
          type: 'Figma',
          title: 'Campus Event Hub — Master Component Library',
          url: 'https://www.figma.com/file/campus-events-neon-ui',
          fileName: 'ui-tokens-v3.fig',
          previewDataUrl: '',
          notes: 'Includes dark neon palette, type scale, buttons, badges, and mobile mockups.',
          status: 'Approved',
          createdAt: isoOffset(-1, -10),
          reviews: [
            {
              reviewerId: 'maya',
              decision: 'Approved',
              comment: 'This saved me hours of guessing margins. Absolute lifesaver!',
              at: isoOffset(-1, -8)
            }
          ]
        },
        {
          id: 'e4',
          taskId: 't4',
          memberId: 'riya',
          type: 'Document',
          title: 'Viva Pitch Deck Draft (14/16 slides)',
          url: 'https://docs.google.com/presentation/d/campus-events-deck',
          fileName: 'eventhub_deck_v2.pptx',
          previewDataUrl: '',
          notes: 'Need final screenshot of the deployed live link on Slide 15.',
          status: 'Pending',
          createdAt: isoOffset(0, -3),
          reviews: []
        },
        {
          id: 'e5',
          taskId: 't7',
          memberId: 'sam',
          type: 'Document',
          title: 'Untitled Blank Doc (Outline coming soon)',
          url: 'https://docs.google.com/document/d/blank-outline-trust-me',
          fileName: '',
          previewDataUrl: '',
          notes: 'Put the title in bold. Will record voiceover tonight probably.',
          status: 'Rejected',
          createdAt: isoOffset(-1, -1),
          reviews: [
            {
              reviewerId: 'maya',
              decision: 'Rejected',
              comment: 'Sam, this doc literally only says "Intro - TBD". Please add the actual script!',
              at: isoOffset(0, -14)
            }
          ]
        }
      ],
      chaosHistory: [
        {
          id: 'c1',
          eventId: 'sir-changes',
          icon: '📋',
          title: 'SIR WANTS CHANGES',
          penalty: '+3 surprise requirements',
          resolution: 'Smile and say "Great feedback!" — Internal screaming reached 104 dB.',
          at: isoOffset(-2, -3)
        },
        {
          id: 'c2',
          eventId: 'internet-betrayal',
          icon: '📡',
          title: 'INTERNET BETRAYAL',
          penalty: '-30 mins + 120ms regret',
          resolution: 'Switch to 1% mobile hotspot — Git push succeeded at 0.2 KB/s.',
          at: isoOffset(-1, -5)
        },
        {
          id: 'c3',
          eventId: 'laptop-update',
          icon: '💻',
          title: 'LAPTOP UPDATE',
          penalty: '-45 mins productivity',
          resolution: 'Wait at 99% forever — Progress moved from 99% to 99.1%.',
          at: isoOffset(0, -7)
        }
      ],
      excuseHistory: [
        {
          id: 'x1',
          memberId: 'sam',
          excuse: "Bro, I'll do it tomorrow.",
          response: 'Breaking news: Tomorrow has been postponed indefinitely.',
          at: isoOffset(-1, -2)
        },
        {
          id: 'x2',
          memberId: 'kabir',
          excuse: "I didn't see the messages.",
          response: 'Read receipts filed a defamation lawsuit against your statement.',
          at: isoOffset(0, -9)
        },
        {
          id: 'x3',
          memberId: 'sam',
          excuse: "I'll do it tonight.",
          response: 'Fun fact: "Tonight" has been officially archived under Mythical Folklore.',
          at: isoOffset(0, -4)
        }
      ],
      investigation: {
        lastScannedAt: null,
        revealed: false,
        votes: [
          { voterId: 'maya', suspectId: 'sam', reason: '1 rejected blank doc and 1 overdue video.' },
          { voterId: 'riya', suspectId: 'sam', reason: 'Quoted "we need to work harder" 4 times today.' }
        ],
        defenses: [
          {
            memberId: 'kabir',
            text: 'My hostel Wi-Fi dropped twice during QA testing. I am uploading screenshots tonight with verified PR notes.',
            at: isoOffset(0, -5)
          },
          {
            memberId: 'sam',
            text: 'I was coordinating the professor meeting and polishing the big-picture strategy! Script v1 drops right after dinner.',
            at: isoOffset(0, -2)
          }
        ]
      },
      activityLog: [
        { id: 'a1', day: 'Day 1', memberId: 'maya', points: 10 },
        { id: 'a2', day: 'Day 2', memberId: 'riya', points: 15 },
        { id: 'a3', day: 'Day 3', memberId: 'maya', points: 35 },
        { id: 'a4', day: 'Day 4', memberId: 'riya', points: 25 },
        { id: 'a5', day: 'Day 5', memberId: 'kabir', points: 8 },
        { id: 'a6', day: 'Day 6', memberId: 'maya', points: 45 },
        { id: 'a7', day: 'Day 6', memberId: 'sam', points: 5 }
      ]
    };
  }

  App.Data = {
    PERSONALITIES,
    AVATARS,
    DIFFICULTY_POINTS,
    STATUS_LIST,
    STATUS_META,
    PRIORITY_META,
    CHAOS_EVENTS,
    EXCUSES,
    ACHIEVEMENTS,
    createDemoState
  };
})(window.ImposterApp);

