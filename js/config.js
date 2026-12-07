/* ==========================================================================
   THE FUTURE CREATIVE — Editable content & configuration
   --------------------------------------------------------------------------
   Everything an instructor may want to change lives in this file:
   wording, guiding questions, domain families and colors, human creative
   capabilities, character limits and the illustrative example.
   The application logic (other js/ files) reads from here and should not
   need editing for routine content changes.
   ========================================================================== */
window.FC = window.FC || {};

FC.config = {
  /* Bump schemaVersion only when the structure of exported JSON changes. */
  schemaVersion: '1.1.0',
  appVersion: '1.0.0',
  storageKey: 'futureCreative.draft.v1',

  publication: {
    title: 'The Future Creative',
    subtitle: 'A Living Journal of Human Creativity in the Age of AI',
    course: 'DMD 2030',
    courseTitle: 'Generative AI for Creative Minds',
    institution: 'University of Connecticut',
    /* Permanent attribution printed at the foot of every page (not editable by students). */
    instructor: 'Matthew Worwood',
    dateKicker: 'Vision recorded'
  },

  /* ---------------------------------------------------------------------
     Forecast time horizons. Used by the form, the visual timeline, the
     prediction boxes and the JSON export. `endYear` positions the markers.
     --------------------------------------------------------------------- */
  horizons: {
    shortTerm: { range: '1–3', label: '1–3 years', startYear: 0, endYear: 3 },
    mediumTerm: { range: '3–5', label: '3–5 years', startYear: 3, endYear: 5 }
  },
  timelineStartLabel: 'Today',

  intro: {
    eyebrow: 'DMD 2030 · Generative AI for Creative Minds',
    text: 'How will artificial intelligence transform your professional domain, and what human creative capabilities will enable professionals to excel in this envisioned future? Contribute your perspective to a living journal documenting how successive generations of DMD 2030 students envision the future of human creativity.',
    question: 'In a future where artificial intelligence can increasingly perform creative tasks, what must humans develop to excel as creative professionals?'
  },

  /* Approximate character limits (enforced in the form). */
  limits: {
    prediction: 130,
    creativeIntent: 300,
    /* Tested: with four resource links, 850 characters always fit at 12 px or larger. */
    metaPrompt: 850,
    platform: 40,
    resourceTitle: 40,
    resourceUrl: 300,
    maxResources: 4,
    workflow: 180,
    consequence: 350,
    capabilityWhy: 250,
    education: 450,
    authorName: 32,
    maxAuthors: 6,
    customDomain: 32
  },

  /* ---------------------------------------------------------------------
     Domain families. `color` is the fixed identity color for each family
     and must stay consistent across academic years. Text colors and tints
     are derived automatically for accessible contrast (see js/color.js).
     --------------------------------------------------------------------- */
  families: [
    { id: 'media', name: 'Media & Entertainment', color: '#2453A6',
      domains: ['Animation', 'Film', 'Television', 'Game Design', 'Photography', 'Content Creation'] },
    { id: 'business', name: 'Business & Commerce', color: '#B52D38',
      domains: ['Finance', 'Marketing', 'Advertising', 'Entrepreneurship', 'Business Management'] },
    { id: 'technology', name: 'Technology & Design', color: '#238052',
      domains: ['Web Design', 'UX/UI Design', 'Software Development', 'Product Design', 'Engineering'] },
    { id: 'arts', name: 'Arts & Humanities', color: '#7952A3',
      domains: ['Creative Writing', 'Fine Art', 'Music', 'Literature', 'History', 'Humanities'] },
    { id: 'society', name: 'Society & Governance', color: '#CE941C',
      domains: ['Political Science', 'Defense', 'Law', 'Public Policy', 'Journalism'] },
    { id: 'science', name: 'Science & Human Development', color: '#168B98',
      domains: ['Education', 'Healthcare', 'Psychology', 'Scientific Research'] },
    { id: 'interdisciplinary', name: 'Interdisciplinary & Emerging Domains', color: '#68717D',
      domains: [] }
  ],
  /* ---------------------------------------------------------------------
     Publication pages. Each contribution is a two-page spread.
     --------------------------------------------------------------------- */
  pages: [
    { id: 1, title: 'Envisioning the Future' },
    { id: 2, title: 'Visualizing the Future' }
  ],

  /* Uploaded image handling (all processing happens in the browser). */
  image: {
    accept: ['image/jpeg', 'image/png', 'image/webp'],
    acceptLabel: 'JPG, JPEG, PNG or WebP',
    recommendedMinWidth: 1600,
    maxFileMB: 25,
    /* Very large images are resized to this width before local storage
       (still well above print resolution for the 7.5 in image area). */
    maxStoredWidth: 3200
  },

  /* Require at least one author before a PDF can be generated. */
  authorsRequired: true,

  customOptionLabel: 'Other or emerging domain — enter your own',
  defaultCustomFamily: 'interdisciplinary',

  /* ---------------------------------------------------------------------
     Human creative capabilities. `icon` refers to a key in js/icons.js.
     --------------------------------------------------------------------- */
  capabilities: [
    { id: 'critical-thinking', name: 'Critical Thinking', icon: 'brain',
      description: 'Evaluating ideas, assumptions, information, and AI-generated outcomes.' },
    { id: 'questioning', name: 'Questioning', icon: 'questioning',
      description: 'Asking meaningful, original, and provocative questions.' },
    { id: 'problem-finding', name: 'Problem Finding', icon: 'problemFinding',
      description: 'Identifying problems and opportunities that others might overlook and seeing familiar problems in new ways.' },
    { id: 'unique-connections', name: 'Making Unique Connections', icon: 'connections',
      description: 'Connecting seemingly unrelated ideas, experiences, perspectives, and knowledge.' },
    { id: 'imagination', name: 'Imagination', icon: 'lightbulb',
      description: 'Envisioning possibilities beyond existing conventions.' },
    { id: 'empathy', name: 'Empathy', icon: 'heart',
      description: 'Understanding human experiences, emotions, and needs.' },
    { id: 'creative-intentionality', name: 'Creative Intentionality', icon: 'compass',
      description: 'Establishing a meaningful purpose and direction for creative work.' },
    { id: 'ethical-judgment', name: 'Ethical Judgment', icon: 'scale',
      description: 'Evaluating the wider implications and consequences of creative decisions.' },
    { id: 'creative-risk-taking', name: 'Creative Risk-Taking', icon: 'diverge',
      description: 'Challenging conventions and embracing uncertainty.' },
    { id: 'personal-expression', name: 'Personal Expression', icon: 'fingerprint',
      description: 'Drawing upon lived experiences, identity, and individual perspectives.' },
    { id: 'future-thinking', name: 'Future Thinking', icon: 'telescope',
      description: 'Anticipating change and envisioning alternative possibilities.' },
    { id: 'creative-problem-solving', name: 'Creative Problem-Solving', icon: 'puzzle',
      description: 'Developing novel and effective responses to complex challenges.' },
    { id: 'creative-persistence', name: 'Creative Persistence', icon: 'mountain',
      description: 'Sustaining effort, experimentation, and refinement in pursuit of creative excellence.' },
    { id: 'collaboration', name: 'Collaboration', icon: 'users',
      description: 'Drawing upon diverse human perspectives to develop meaningful creative outcomes.' }
  ],

  /* ---------------------------------------------------------------------
     Form sections: titles, guiding questions and guidance text.
     --------------------------------------------------------------------- */
  sections: {
    domain: {
      title: 'Creative Domain',
      question: 'What professional domain are you envisioning?',
      guidance: 'Choose the professional domain your group will imagine. Its family color becomes the accent of your publication page, so readers can recognise domains across years of the journal.',
      customLabel: 'Name your domain',
      customFamilyLabel: 'Closest domain family'
    },
    date: {
      title: 'Date of Vision',
      question: 'When is this vision being recorded?',
      guidance: 'Set automatically from today’s date. Each contribution is a snapshot of how the future looked from this moment, so future readers can measure your predictions against what actually happened.'
    },
    shortTerm: {
      title: 'The Short-Term Future',
      question: 'How might artificial intelligence transform your professional domain within the next 1–3 years?',
      guidance: 'Forecast changes in phases: short-term (1–3 years) and medium-term (3–5 years). These forecasts will inform your creative deliverables. Write three concise, specific developments you anticipate, each a single meaningful statement rather than a list of keywords.',
      consider: ['Changes to creative workflows', 'Automation and augmentation', 'Professional responsibilities', 'Creative opportunities', 'Emerging industry practices', 'Changes to existing skills']
    },
    mediumTerm: {
      title: 'The Medium-Term Future',
      question: 'How might artificial intelligence transform your professional domain within the next 3–5 years?',
      guidance: 'Building on your short-term forecast, look beyond today’s technology. These forecasts will inform your creative deliverables. Describe three more significant shifts in how the domain works, who does what, and why human creativity matters.',
      consider: ['Professional roles', 'Creative production', 'Industry structures', 'Business models', 'Human–AI collaboration', 'The value and purpose of human creativity']
    },
    workflow: {
      title: 'The Future Creative Workflow',
      question: 'How should creative professionals integrate AI into the workflows of your envisioned future?',
      guidance: 'Considering your envisioned future, identify specific tasks within your professional domain that creative professionals should explore automating with AI, augmenting with AI, and preserving as exclusively human responsibilities.',
      note: 'Be specific about the task. Avoid broad statements such as “automate repetitive work” or “augment creativity.” Instead, identify recognizable tasks within your professional domain, such as wireframe mockups, storyboarding, idea generation, character development, audience research, scriptwriting, or editing.',
      fieldHint: 'One concise sentence naming the task and explaining why.'
    },
    consequence: {
      title: 'The Unintended Consequence',
      question: 'What potential unintended consequence might emerge as a direct result of your envisioned future, and how might it impact creative professionals or the wider industry?',
      guidance: 'In 1–2 sentences, trace a clear line from your predictions to an outcome nobody necessarily planned for. It may be desirable or undesirable; avoid general concerns about AI that are not connected to your vision.',
      consider: ['Creative development', 'Professional opportunities', 'Creative diversity and originality', 'Industry standards', 'Human agency', 'Access and participation', 'Development of expertise']
    },
    advantage: {
      title: 'The Human Advantage',
      question: 'Which human creative capability will be particularly important in helping professionals excel and move beyond the creative capabilities of AI in your envisioned future?',
      guidance: 'Select one primary capability. These are not abilities only humans possess; they are capabilities people must actively develop and exercise to keep creative agency, challenge AI-generated possibilities, and pursue higher levels of creativity.',
      whyLabel: 'Why will this human creative capability be particularly valuable in your envisioned future?'
    },
    education: {
      title: 'Educating the Future Creative',
      question: 'What should we prioritize in education to help future professionals excel creatively in your envisioned future, and why is this critical?',
      guidance: 'In 2–3 sentences, make one specific recommendation and explain why it matters. Connect it to your vision, your unintended consequence, or your chosen capability, and think beyond teaching people how to use AI tools.',
      consider: ['Exercise creative agency', 'Challenge conventional thinking', 'Develop original ideas', 'Recognise meaningful opportunities', 'Establish creative intent', 'Critically evaluate AI-generated content', 'Pursue higher levels of creativity']
    },
    visual: {
      title: 'Visualizing the Future',
      question: 'What does the future of creativity look like in your professional domain?',
      guidance: 'Drawing upon your predictions, proposed creative workflows, and understanding of the human creative capabilities that will be valuable in your envisioned future, generate an image that visually communicates the future of creativity within your professional domain.',
      note: 'Your image should communicate a thoughtful vision of the relationship between human creativity and artificial intelligence rather than simply depicting a futuristic workplace or advanced technology.',
      uploadHint: 'Landscape orientation recommended, 16:9 or 4:3, at least 1600 pixels wide. JPG, PNG or WebP.'
    },
    intent: {
      title: 'Creative Intent',
      question: 'What are you intentionally communicating through your image about the future of creativity within your professional domain?',
      guidance: 'In 1–2 sentences, explain how the image connects to your envisioned future, the evolving relationship between humans and AI, and the importance of human creative agency.'
    },
    metaPrompt: {
      title: 'The Meta-Prompt',
      question: 'What was the final prompt you used to generate this image?',
      guidance: 'Paste the complete final prompt used to generate your selected image. It should reflect your group’s creative intentions, your understanding of your professional domain, and your envisioned relationship between humans and artificial intelligence.'
    },
    platform: {
      title: 'Generative AI Platform',
      question: 'Which generative AI platform did you use to create the image?',
      guidance: 'For example Adobe Firefly, ChatGPT, Midjourney, Gemini, or another image-generation platform.',
      placeholder: 'e.g. Adobe Firefly'
    },
    resources: {
      title: 'Project Resources',
      question: 'Are there resources that extend your vision?',
      guidance: 'Optional. Provide links to any relevant resources or creative artifacts developed as part of your group project or requested by the instructor.',
      consider: ['Group research presentations', 'Websites', 'Videos or animations', 'Research documents', 'Interactive experiences', 'Additional AI-generated creative artifacts'],
      addLabel: 'Add resource',
      notice: 'Check that your instructor has permission to open every link (for example, set shared files to “anyone with the link can view”).'
    },
    authors: {
      title: 'Authors',
      question: 'Who authored this vision?',
      guidance: 'Enter the full name of each group member, one name per field. Select Add author for each additional member. Names appear under AUTHORS on the exported publication page. Do not include student ID numbers, email addresses, or other personal information.',
      placeholder: 'Full name',
      addLabel: 'Add author',
      notice: 'Author names will appear on the exported publication page.'
    }
  },

  /* ---------------------------------------------------------------------
     The Future Creative Workflow: three intentional decisions about AI.
     `icon` refers to a key in js/icons.js.
     --------------------------------------------------------------------- */
  workflowModes: [
    { id: 'automate', name: 'Automate', tagline: 'Delegate to AI', icon: 'cog',
      question: 'What specific task should creative professionals explore automating with AI, and why?',
      help: 'Identify a task that could be largely delegated to AI, allowing professionals to redirect their time and attention toward other aspects of creative production.' },
    { id: 'augment', name: 'Augment', tagline: 'Collaborate with AI', icon: 'blend',
      question: 'What specific task should creative professionals explore augmenting with AI, and why?',
      help: 'Identify a task in which AI could enhance or expand human creative capabilities while the creative professional remains actively engaged in the process.' },
    { id: 'human', name: 'Exclusively Human', tagline: 'Preserve Human Ownership', icon: 'fingerprint',
      question: 'What specific task should creative professionals intentionally preserve as an exclusively human responsibility, and why?',
      help: 'Identify a task that you believe should remain under human ownership to safeguard creative agency, intentionality, originality, or higher levels of creativity. This should represent an intentional decision about how AI should be used, rather than an assumption about what AI is technically incapable of doing.' }
  ],

  /* Placeholder text shown in the live preview before fields are filled. */
  previewPlaceholders: {
    domain: 'Your Domain',
    family: 'Domain family',
    shortTerm: ['Your first short-term development will appear here.', 'Your second short-term development will appear here.', 'Your third short-term development will appear here.'],
    mediumTerm: ['Your first medium-term development will appear here.', 'Your second medium-term development will appear here.', 'Your third medium-term development will appear here.'],
    workflow: {
      automate: 'The task you would delegate to AI, and why.',
      augment: 'The task you would augment with AI, and why.',
      human: 'The task you would keep exclusively human, and why.'
    },
    consequence: 'Your unintended consequence will appear here, connecting your envisioned future to an outcome that was not necessarily anticipated.',
    capability: 'Select a Capability',
    capabilityDef: 'The human creative capability you select becomes the focal point of this page.',
    capabilityWhy: 'Your explanation of why this capability will matter will appear here.',
    education: 'Your educational recommendation will appear here as the concluding statement of your page.',
    authors: 'Author names will appear here',
    image: 'Your image will appear here',
    intent: 'Your creative intent statement will appear here, beneath your image.',
    metaPrompt: 'The complete final prompt used to generate your image will appear here.',
    platform: 'Platform'
  },

  /* ---------------------------------------------------------------------
     Illustrative example (loaded by the "Load example" button).
     --------------------------------------------------------------------- */
  example: {
    domainKey: 'media::Animation',
    customDomain: '',
    customFamily: 'interdisciplinary',
    shortTerm: [
      'Generative tools will draft storyboards, in-betweens, and lip-sync passes, letting small teams prototype whole sequences in days.',
      'Animators will spend less time on repetitive frames and more time directing performance, timing, and the emotional beats of a scene.',
      'Studios will adopt provenance standards documenting which assets were hand-made, AI-assisted, or fully generated.'
    ],
    mediumTerm: [
      'The animator’s role will shift from frame-maker to performance director who guides, critiques, and refines AI-generated motion.',
      'Personalized animated stories will adapt to each viewer, challenging the idea of a single, authored version of a film.',
      'Independent creators will rival studio output, pushing studios to compete on distinctive vision rather than production capacity.'
    ],
    workflow: {
      automate: 'Automate in-betweening and lip-sync cleanup, so animators can focus on key poses, timing, and the performance choices that give a character life.',
      augment: 'Augment storyboarding with rapid AI shot variations that directors critique and refine, widening the options a team explores before committing.',
      human: 'Keep character development exclusively human, so a character’s motives, flaws, and emotional arc come from the lived experience and intent of its creators.'
    },
    consequence: 'As AI absorbs the entry-level in-betweening and cleanup work, junior animators may lose the years of hands-on practice through which expertise and a personal style were traditionally formed, narrowing the pipeline of future masters.',
    capability: 'creative-intentionality',
    capabilityWhy: 'When motion can be generated instantly, an animator’s value lies in knowing why a character moves: defining the purpose, feeling, and meaning that every generated frame must serve.',
    education: 'Animation programs should keep hand-made, foundational practice at the core of the curriculum, introducing AI only once students can articulate their own intent and critically evaluate motion. Without this grounding, graduates risk becoming operators of tools rather than authors of performances, unable to recognize when AI output falls short of meaningful storytelling.',
    authors: ['Alex Rivera', 'Jordan Chen', 'Maya Okafor'],
    /* Illustrative placeholder artwork (not AI-generated) bundled with the app. */
    exampleImage: 'assets/example/example-visual.svg',
    creativeIntent: 'The animator’s hand still sets every key pose while AI fills the space between, showing a future where generated motion serves human intention rather than replacing it.',
    metaPrompt: 'Editorial illustration, wide 16:9 composition. A character animator at a drawing desk sketches three bold key poses of a small fox leaping across the page. Between the sketches, soft translucent in-between frames appear, generated by an unseen assistant, rendered as faint cyan line work that clearly follows the direction of the artist’s pencil. The artist’s hand and pencil are sharp and warm; the generated frames are lighter and slightly unfinished, emphasizing that the human defines intent, timing and emotion. Calm studio light, paper textures, muted blue and warm neutral palette, minimal background, no screens, no robots, no futuristic interface clichés. Thoughtful, optimistic, human-centered mood.',
    platform: 'Adobe Firefly',
    resources: [
      { title: 'Group research presentation', url: 'https://example.com/future-of-animation/presentation' },
      { title: 'Animated concept test', url: 'https://example.com/future-of-animation/concept-test' }
    ]
  }
};
