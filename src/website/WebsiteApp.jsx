import React, { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  BrainCircuit,
  Check,
  ChevronDown,
  FileImage,
  FileText,
  GraduationCap,
  Layers,
  Lightbulb,
  Menu,
  MessageCircle,
  Moon,
  NotebookPen,
  PenLine,
  Play,
  Plus,
  ScanLine,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Languages,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import FluidInkField from './FluidInkField.jsx';
import walkthroughVideoUrl from './extension-guideline.mp4';

gsap.registerPlugin(ScrollTrigger);

const navigation = [
  ['Features', '#features'],
  ['How it works', '#walkthrough'],
  ['Use cases', '#use-cases'],
  ['Pricing', '#pricing'],
  ['About', '#about'],
];

const highlights = [
  { icon: BookOpen, label: 'Question understanding' },
  { icon: Layers, label: 'Multi-subject support' },
  { icon: FileImage, label: 'Visual question analysis' },
  { icon: GraduationCap, label: 'Personalised learning tools' },
];

const steps = [
  {
    number: '01',
    icon: ScanLine,
    title: 'Start with a question',
    text: 'Select a question on a page or bring relevant study material.',
  },
  {
    number: '02',
    icon: BrainCircuit,
    title: 'Let StudyPulse explore it',
    text: 'StudyPulse works through the prompt and the ideas behind it.',
  },
  {
    number: '03',
    icon: Lightbulb,
    title: 'Explore the explanation',
    text: 'Review a clear explanation, then keep learning at your pace.',
  },
];

const featureCards = [
  { icon: BrainCircuit, title: 'Intelligent Question Analysis', text: 'Get step-by-step help that builds understanding.', href: '#how-it-works' },
  { icon: Layers, title: 'Multiple question formats', text: 'Get help with a range of study questions and prompts.', href: '#how-it-works' },
  { icon: Lightbulb, title: 'Clear explanations', text: 'Follow the reasoning, not just a final answer.', href: '#how-it-works' },
  { icon: FileImage, title: 'Image analysis', text: 'Work with visual questions and screenshots.', href: '#learning-experience' },
  { icon: ScanLine, title: 'Page scanning', text: 'Bring the relevant part of a webpage into focus.', href: '#how-it-works' },
  { icon: GraduationCap, title: 'Subject-aware help', text: 'Explore concepts across the subjects you are studying.', href: '#use-cases' },
];

const studyTools = [
  { icon: MessageCircle, title: 'AI Chat', screen: 'chat' },
  { icon: PenLine, title: 'Writing Assistant', screen: 'write' },
  { icon: Check, title: 'Grammar Correction', screen: 'correct' },
  { icon: Languages, title: 'Translation', screen: 'write' },
  { icon: FileText, title: 'Summarisation', screen: 'summarise' },
  { icon: NotebookPen, title: 'Notes', screen: 'notes' },
  { icon: Layers, title: 'Flashcards', screen: 'notes' },
  { icon: Play, title: 'Practice Quizzes', screen: 'notes' },
];

const extensionScreens = [
  { id: 'hub', label: 'Popup', title: 'Popup Dashboard' },
  { id: 'chat', label: 'Chat', title: 'AI Study Chat' },
  { id: 'write', label: 'Write', title: 'Write & Translate' },
  { id: 'correct', label: 'Correct', title: 'Grammar Studio' },
  { id: 'summarise', label: 'Summarise', title: 'Docs & Visuals' },
  { id: 'notes', label: 'Notes', title: 'Knowledge Hub' },
];

const useCases = [
  { icon: MessageCircle, title: 'Practice & revision', description: 'Turn study topics into focused practice with quizzes and flashcards.' },
  { icon: BookOpen, title: 'Understanding difficult subjects', description: 'Break challenging ideas into clear, connected explanations.' },
  { icon: BrainCircuit, title: 'Reviewing answer reasoning', description: 'Explore why an answer works, not just what the answer is.' },
  { icon: FileText, title: 'Reviewing learning materials', description: 'Find the important ideas across the material you are studying.' },
  { icon: PenLine, title: 'Learning from documents', description: 'Turn longer reading into concise, useful takeaways.' },
  { icon: AudioLines, title: 'Improving your writing', description: 'Refine your writing and understand suggested improvements.' },
  { icon: Layers, title: 'Organising study notes', description: 'Keep notes and revision material together in one study flow.' },
];

const principles = [
  { icon: Zap, title: 'One unified learning assistant' },
  { icon: Search, title: 'Simple question interaction' },
  { icon: Star, title: 'Clear explanations' },
  { icon: Layers, title: 'Multiple learning tools' },
  { icon: ShieldCheck, title: 'A consistent experience' },
];

const questions = [
  {
    question: 'What is StudyPulse?',
    answer: 'StudyPulse is an AI-powered study companion that brings question help, writing tools, summaries, and study notes together.',
  },
  {
    question: 'How does the StudyPulse extension work?',
    answer: 'Open StudyPulse alongside a page you are studying, choose a tool, and provide the question or content you want help with.',
  },
  {
    question: 'Which subjects and formats can I use?',
    answer: 'StudyPulse is designed to help with a wide range of subjects and supports text, webpages, PDFs, and visual questions.',
  },
  {
    question: 'Can I use StudyPulse with PDFs?',
    answer: 'Yes. Use the study tools to work with PDFs, summarise material, and save useful ideas as notes.',
  },
];

function HeroWord({ text, delay, accent = false }) {
  return (
    <span className={`sp-hero-word${accent ? ' sp-hero-word-accent' : ''}`}>
      {Array.from(text).map((letter, index) => (
        <span
          key={index}
          className="sp-hero-letter"
          aria-hidden="true"
          style={{ '--letter-delay': `${delay + index * 24}ms` }}
        >
          {letter}
        </span>
      ))}
    </span>
  );
}

function Brand() {
  return (
    <a className="sp-brand" href="#home" aria-label="StudyPulse home">
      <img className="sp-brand-wordmark" src="/StudyPulse%20Education%20Logo%20light%20theme.png" alt="" />
      <img
        className="sp-brand-wordmark-dark"
        src="/StudyPulse%20Education%20Logo.png"
        alt=""
        aria-hidden="true"
      />
    </a>
  );
}

function ScreenAction({ children, primary = false }) {
  return <span className={`sp-screen-action ${primary ? 'primary' : ''}`}>{children}</span>;
}

function ScreenChip({ children, active = false }) {
  return <span className={`sp-screen-chip ${active ? 'active' : ''}`}>{children}</span>;
}

function ExtensionScreenPreview({ activeScreen, setActiveScreen }) {
  const selected = extensionScreens.find((screen) => screen.id === activeScreen) || extensionScreens[0];

  return (
    <div className="sp-extension-preview" aria-label={`${selected.title} screen preview`}>
      <div className="sp-preview-topbar">
        <div className="sp-preview-brand">
          <img
            className="sp-preview-studypulse-logo"
            src="/StudyPulse%20Education%20Logo%20light%20theme.png"
            alt="StudyPulse"
          />
          <img
            className="sp-preview-wordmark-dark"
            src="/StudyPulse%20Education%20Logo.png"
            alt=""
            aria-hidden="true"
          />
        </div>
        <span className="sp-preview-caption">EXTENSION PREVIEW</span>
      </div>
      <div className="sp-preview-layout">
        <nav className="sp-preview-nav" aria-label="Preview screens">
          {extensionScreens.map((screen) => (
            <button
              key={screen.id}
              className={screen.id === selected.id ? 'active' : ''}
              type="button"
              onClick={() => setActiveScreen(screen.id)}
              aria-current={screen.id === selected.id ? 'page' : undefined}
            >
              {screen.label}
            </button>
          ))}
        </nav>
        <div key={selected.id} className={`sp-preview-content sp-preview-${selected.id}`}>
          <div className="sp-preview-screen-heading">
            <div>
              <span className="sp-preview-eyebrow">{selected.id === 'hub' ? 'YOUR STUDY COMPANION' : selected.title.toUpperCase()}</span>
              <h3>{selected.title}</h3>
            </div>
            {selected.id === 'hub' && <span className="sp-preview-status">Ready</span>}
          </div>

          {selected.id === 'hub' && (
            <>
              <article className="sp-preview-card sp-preview-hero-card">
                <span className="sp-preview-eyebrow">QUESTION ASSISTANT</span>
                <h4>Get a clear answer and why.</h4>
                <p>Capture a question or open the assistant alongside your page.</p>
                <div className="sp-preview-actions">
                  <ScreenAction primary>Snip a question</ScreenAction>
                  <ScreenAction>Open assistant</ScreenAction>
                </div>
              </article>
              <div className="sp-preview-section-title">STUDY TOOLS</div>
              <div className="sp-preview-tool-grid">
                <ScreenAction>Study Studio</ScreenAction>
                <ScreenAction>Summarise page</ScreenAction>
              </div>
              <div className="sp-preview-card sp-preview-profile">
                <div className="sp-preview-section-title">SOLVER PROFILE</div>
                <div className="sp-preview-profile-options">
                  <ScreenChip>Silent</ScreenChip><ScreenChip>Subtle</ScreenChip><ScreenChip active>Tutor</ScreenChip>
                </div>
              </div>
            </>
          )}

          {selected.id === 'chat' && (
            <>
              <div className="sp-preview-toolbar">
                <ScreenChip active>✓ Page Context</ScreenChip>
                <ScreenAction>Prompts</ScreenAction><ScreenAction>History</ScreenAction>
              </div>
              <div className="sp-preview-section-title">QUICK ACTIONS</div>
              <div className="sp-preview-chip-grid">
                <ScreenChip>Explain Simply</ScreenChip><ScreenChip>With Examples</ScreenChip>
                <ScreenChip>Key Terms</ScreenChip><ScreenChip>Summarise Page</ScreenChip>
                <ScreenChip>Study Notes</ScreenChip>
              </div>
              <article className="sp-preview-card">
                <span className="sp-preview-eyebrow">YOUR STUDY ASSISTANT</span>
                <h4>What would you like to understand?</h4>
                <p>Choose a quick action or ask a question about this page.</p>
              </article>
              <div className="sp-preview-input">Ask a follow-up question… <ScreenAction primary>Send</ScreenAction></div>
            </>
          )}

          {selected.id === 'write' && (
            <>
              <div className="sp-preview-toolbar">
                <ScreenChip active>Writing Studio</ScreenChip><ScreenChip>Translate</ScreenChip>
              </div>
              <div className="sp-preview-chip-grid">
                <ScreenChip active>Email Writer</ScreenChip><ScreenChip>Email Reply</ScreenChip>
                <ScreenChip>Subject Lines</ScreenChip><ScreenChip>Tone Changer</ScreenChip>
                <ScreenChip>Shorten</ScreenChip><ScreenChip>Expand</ScreenChip>
              </div>
              <article className="sp-preview-card">
                <div className="sp-preview-card-heading"><span className="sp-preview-eyebrow">TONE</span><ScreenAction>Use Page Selection</ScreenAction></div>
                <div className="sp-preview-chip-grid sp-preview-tones">
                  <ScreenChip active>Professional</ScreenChip><ScreenChip>Friendly</ScreenChip><ScreenChip>Formal</ScreenChip>
                </div>
                <span className="sp-preview-eyebrow">KEY POINTS FOR EMAIL</span>
                <div className="sp-preview-input tall">Add bullet points, a draft, or reply instructions…</div>
                <ScreenAction primary>Generate Writing</ScreenAction>
              </article>
            </>
          )}

          {selected.id === 'correct' && (
            <article className="sp-preview-card">
              <div className="sp-preview-card-heading">
                <span className="sp-preview-eyebrow">GRAMMAR, SPELLING & LANGUAGE CHECK</span>
                <ScreenAction>Use Selection</ScreenAction>
              </div>
              <div className="sp-preview-toolbar">
                <ScreenAction>American English</ScreenAction><ScreenChip active>✓ Preserve my meaning</ScreenChip>
              </div>
              <div className="sp-preview-chip-grid">
                <ScreenChip active>✓ Grammar</ScreenChip><ScreenChip active>✓ Spelling</ScreenChip>
                <ScreenChip active>✓ Punctuation</ScreenChip><ScreenChip active>✓ Sentence Flow</ScreenChip>
              </div>
              <div className="sp-preview-input tall">Paste text to check and improve…</div>
              <ScreenAction primary>Check &amp; Correct</ScreenAction>
            </article>
          )}

          {selected.id === 'summarise' && (
            <>
              <div className="sp-preview-toolbar">
                <ScreenChip active>Page / Text</ScreenChip><ScreenChip>PDF &amp; Docs</ScreenChip><ScreenChip>Visual &amp; OCR</ScreenChip>
              </div>
              <article className="sp-preview-card">
                <span className="sp-preview-eyebrow">SUMMARISE WEBPAGE OR SELECTED SECTION</span>
                <p>Leave this empty to summarise the current page, or paste a section to focus on specific content.</p>
                <div className="sp-preview-input tall">Optional: paste a section to summarise…</div>
                <div className="sp-preview-actions">
                  <ScreenAction primary>Summarise &amp; Extract Notes</ScreenAction><ScreenAction>Selection Only</ScreenAction>
                </div>
              </article>
            </>
          )}

          {selected.id === 'notes' && (
            <>
              <div className="sp-preview-toolbar">
                <ScreenChip active>Knowledge Library</ScreenChip><ScreenChip>Study &amp; Revision</ScreenChip>
              </div>
              <article className="sp-preview-card">
                <div className="sp-preview-card-heading">
                  <div><span className="sp-preview-eyebrow">YOUR KNOWLEDGE LIBRARY</span><p>Keep useful notes and pages together.</p></div>
                  <ScreenAction primary>+ Add a note</ScreenAction>
                </div>
                <div className="sp-preview-toolbar"><ScreenAction>Search your notes…</ScreenAction><ScreenAction>Save this page</ScreenAction></div>
                <span className="sp-preview-eyebrow">BROWSE BY FOLDER</span>
                <div className="sp-preview-chip-grid">
                  <ScreenChip active>All notes</ScreenChip><ScreenChip>General</ScreenChip>
                  <ScreenChip>Exam Prep</ScreenChip><ScreenChip>Reading Notes</ScreenChip>
                </div>
                <div className="sp-preview-empty">Save a useful response or create a note to keep it here.</div>
              </article>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ children }) {
  return <span className="sp-section-label"><i />{children}</span>;
}

export default function WebsiteApp() {
  const [lightTheme, setLightTheme] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeScreen, setActiveScreen] = useState('hub');
  const [activeUseCaseIndex, setActiveUseCaseIndex] = useState(0);
  const [isUseCaseSectionVisible, setIsUseCaseSectionVisible] = useState(false);
  const [isUseCaseInteracting, setIsUseCaseInteracting] = useState(false);
  const [isSmallScreen, setIsSmallScreen] = useState(
    () => window.matchMedia('(max-width: 700px)').matches,
  );
  const [isFeatureSectionVisible, setIsFeatureSectionVisible] = useState(false);
  const [isFeatureInteracting, setIsFeatureInteracting] = useState(false);
  const [isDocumentVisible, setIsDocumentVisible] = useState(
    () => document.visibilityState === 'visible',
  );
  const [featuresExpanded, setFeaturesExpanded] = useState(false);
  const [activeFeatureIndex, setActiveFeatureIndex] = useState(0);
  const [walkthroughMessage, setWalkthroughMessage] = useState('');
  const [isWalkthroughMuted, setIsWalkthroughMuted] = useState(false);
  const [isWalkthroughVisible, setIsWalkthroughVisible] = useState(false);
  const siteRef = useRef(null);
  const featureSectionRef = useRef(null);
  const featureOpenRef = useRef(null);
  const featureCursorRef = useRef(null);
  const featureScrollLockedRef = useRef(false);
  const featureOrbitRef = useRef(null);
  const featureDetailRef = useRef(null);
  const howStepsRef = useRef(null);
  const walkthroughVideoRef = useRef(null);
  const useCaseListRef = useRef(null);
  const useCaseScrollDirectionRef = useRef(1);

  const closeMenu = () => setMenuOpen(false);
  const expandFeatures = useCallback(() => setFeaturesExpanded(true), []);
  const activeUseCase = useCases[activeUseCaseIndex];
  const ActiveUseCaseIcon = activeUseCase.icon;
  const ActiveFeatureIcon = featureCards[activeFeatureIndex].icon;
  const scrollToUseCase = useCallback((index, isAutomatic = false) => {
    const list = useCaseListRef.current;
    const item = list?.querySelector(`[data-use-case-index="${index}"]`);
    if (!list || !item) return;

    if (!isAutomatic) useCaseScrollDirectionRef.current = 1;
    setActiveUseCaseIndex(index);
    const listBounds = list.getBoundingClientRect();
    const itemBounds = item.getBoundingClientRect();
    list.scrollTo({
      top: list.scrollTop + itemBounds.top - listBounds.top - (list.clientHeight - itemBounds.height) / 2,
      behavior: isSmallScreen || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }, [isSmallScreen]);
  const lockFeatureScroll = useCallback(() => {
    if (featureScrollLockedRef.current) return;
    featureScrollLockedRef.current = true;
    document.documentElement.classList.add('sp-feature-scroll-locked');
  }, []);
  const unlockFeatureScroll = useCallback(() => {
    if (!featureScrollLockedRef.current) return;
    featureScrollLockedRef.current = false;
    document.documentElement.classList.remove('sp-feature-scroll-locked');
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 700px)');
    const updateScreenSize = () => setIsSmallScreen(mediaQuery.matches);
    mediaQuery.addEventListener('change', updateScreenSize);
    return () => mediaQuery.removeEventListener('change', updateScreenSize);
  }, []);

  useEffect(() => {
    const list = useCaseListRef.current;
    if (!list || typeof IntersectionObserver === 'undefined') return undefined;

    let observer;
    const observeItems = () => {
      observer?.disconnect();
      if (window.matchMedia('(max-width: 700px)').matches) return;

      const verticalInset = Math.max(0, Math.floor((list.clientHeight - 24) / 2));
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveUseCaseIndex(Number(entry.target.dataset.useCaseIndex));
          }
        });
      }, {
        root: list,
        rootMargin: `-${verticalInset}px 0px -${verticalInset}px 0px`,
        threshold: 0,
      });

      list.querySelectorAll('[data-use-case-index]').forEach((item) => observer.observe(item));
    };

    observeItems();
    window.addEventListener('resize', observeItems);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', observeItems);
    };
  }, []);

  useEffect(() => {
    const section = featureSectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(([entry]) => {
      setIsFeatureSectionVisible(entry.isIntersecting);
    }, { threshold: 0.1 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const section = siteRef.current?.querySelector('#use-cases');
    if (!section || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(([entry]) => {
      setIsUseCaseSectionVisible(entry.isIntersecting);
    }, { threshold: 0.25 });
    const handleVisibilityChange = () => {
      setIsDocumentVisible(document.visibilityState === 'visible');
    };

    observer.observe(section);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const list = useCaseListRef.current;
    if (
      !list
      || isSmallScreen
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || !isUseCaseSectionVisible
      || !isDocumentVisible
      || isUseCaseInteracting
    ) return undefined;

    let frame = 0;
    let previousTime = 0;
    const scroll = (timestamp) => {
      if (previousTime) {
        const distance = (timestamp - previousTime) * 0.12;
        const maxScroll = list.scrollHeight - list.clientHeight;
        const nextPosition = list.scrollTop + distance * useCaseScrollDirectionRef.current;

        if (nextPosition >= maxScroll) {
          list.scrollTop = maxScroll;
          useCaseScrollDirectionRef.current = -1;
        } else if (nextPosition <= 0) {
          list.scrollTop = 0;
          useCaseScrollDirectionRef.current = 1;
        } else {
          list.scrollTop = nextPosition;
        }
      }

      previousTime = timestamp;
      frame = window.requestAnimationFrame(scroll);
    };

    frame = window.requestAnimationFrame(scroll);
    return () => window.cancelAnimationFrame(frame);
  }, [isDocumentVisible, isSmallScreen, isUseCaseInteracting, isUseCaseSectionVisible]);

  useEffect(() => {
    const site = siteRef.current;
    if (!site) return;

    let refreshFrame = 0;
    const context = gsap.context(() => {
      const hero = site.querySelector('.sp-hero');
      const heroWords = hero.querySelectorAll('.sp-hero-word:not(.sp-hero-word-accent)');
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const revealWords = (words, progress) => {
        const activeCount = Math.ceil(progress * words.length);
        words.forEach((word, index) => word.classList.toggle('is-lit', index < activeCount));
      };

      ScrollTrigger.create({
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        onUpdate: (self) => revealWords(heroWords, self.progress),
      });
      const studyPulseIntroSection = site.querySelector('.sp-study-intro');
      if (!isSmallScreen && !prefersReducedMotion && studyPulseIntroSection) {
        const track = studyPulseIntroSection.querySelector('.sp-study-intro-copy');
        const pin = studyPulseIntroSection.querySelector('.sp-study-intro-pin');
        const header = site.querySelector('.sp-site-header');
        gsap.fromTo(track,
          { x: () => window.innerWidth },
          {
            x: () => -track.scrollWidth,
            ease: 'none',
            scrollTrigger: {
              trigger: studyPulseIntroSection,
              pin,
              start: () => `top top+=${Math.round(header?.getBoundingClientRect().height ?? 73)}`,
              end: () => `+=${window.innerWidth + track.scrollWidth}`,
              scrub: true,
              invalidateOnRefresh: true,
            },
          },
        );
      }
      site.querySelectorAll('.sp-scroll-phrase:not(.sp-pinned-phrase)').forEach((phrase) => {
        const phraseWords = phrase.querySelectorAll('.sp-scroll-word');
        const isHeroDescription = phrase.classList.contains('sp-hero-description');
        ScrollTrigger.create({
          trigger: phrase,
          start: isHeroDescription ? 'top 55%' : 'top 80%',
          end: 'bottom 35%',
          onUpdate: (self) => revealWords(phraseWords, self.progress),
        });
      });

      refreshFrame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    }, site);

    return () => {
      window.cancelAnimationFrame(refreshFrame);
      context.revert();
    };
  }, [isSmallScreen]);

  useEffect(() => {
    if (isSmallScreen && featureScrollLockedRef.current) unlockFeatureScroll();
    if (featuresExpanded) return undefined;

    const section = featureSectionRef.current;
    const button = featureOpenRef.current;
    const cursor = featureCursorRef.current;
    if (!section || !button || !cursor) return undefined;

    let timeline;
    const trigger = ScrollTrigger.create({
      trigger: section,
      start: 'center center',
      once: true,
      onEnter: () => {
        if (isSmallScreen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          expandFeatures();
          return;
        }

        lockFeatureScroll();
        const sectionRect = section.getBoundingClientRect();
        const buttonRect = button.getBoundingClientRect();
        gsap.set(cursor, {
          x: window.innerWidth * 0.84 - sectionRect.left,
          y: window.innerHeight * 0.78 - sectionRect.top,
          autoAlpha: 1,
          scale: 1,
        });
        timeline = gsap.timeline();
        timeline
          .to(cursor, {
            x: buttonRect.left + buttonRect.width / 2 - sectionRect.left,
            y: buttonRect.top + buttonRect.height / 2 - sectionRect.top,
            duration: 0.85,
            ease: 'power2.inOut',
          })
          .to(cursor, { scale: 0.78, duration: 0.1, ease: 'power1.in' })
          .call(expandFeatures)
          .to(cursor, { autoAlpha: 0, duration: 0.2, ease: 'power1.out' });
      },
    });

    return () => {
      trigger.kill();
      timeline?.kill();
      gsap.set(cursor, { autoAlpha: 0 });
    };
  }, [expandFeatures, featuresExpanded, isSmallScreen, lockFeatureScroll, unlockFeatureScroll]);

  useEffect(() => {
    if (isSmallScreen) {
      unlockFeatureScroll();
      return undefined;
    }
    if (!featuresExpanded || !featureScrollLockedRef.current) return undefined;

    const centerOrbitTimer = window.setTimeout(() => {
      if (!featureScrollLockedRef.current) return;

      const orbit = featureOrbitRef.current;
      const header = siteRef.current?.querySelector('.sp-site-header');
      if (!orbit) return;

      const orbitBounds = orbit.getBoundingClientRect();
      const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
      const availableCenter = (headerBottom + window.innerHeight) / 2;
      const orbitCenter = orbitBounds.top + orbitBounds.height / 2;
      window.scrollBy({
        top: orbitCenter - availableCenter,
        behavior: 'instant',
      });
    }, 450);
    const unlockTimer = window.setTimeout(unlockFeatureScroll, 1250);
    return () => {
      window.clearTimeout(centerOrbitTimer);
      window.clearTimeout(unlockTimer);
    };
  }, [featuresExpanded, isSmallScreen, unlockFeatureScroll]);

  useEffect(() => () => unlockFeatureScroll(), [unlockFeatureScroll]);

  useEffect(() => {
    const orbit = featureOrbitRef.current;
    if (!featuresExpanded || !orbit || isSmallScreen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const context = gsap.context(() => {
      gsap.fromTo(orbit,
        { scale: 0.94, y: 12 },
        { scale: 1, y: 0, duration: 0.38, ease: 'back.out(1.25)' },
      );
      gsap.fromTo(orbit.querySelectorAll('.sp-feature-node'),
        { scale: 0.35 },
        { scale: 1, duration: 0.38, stagger: 0.07, delay: 0.08, ease: 'back.out(1.7)' },
      );
    }, orbit);
    const refreshFrame = window.requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      window.cancelAnimationFrame(refreshFrame);
      context.revert();
    };
  }, [featuresExpanded, isSmallScreen]);

  useEffect(() => {
    const detail = featureDetailRef.current;
    if (!featuresExpanded || !detail || isSmallScreen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    gsap.fromTo(detail,
      { autoAlpha: 0, y: 8 },
      { autoAlpha: 1, y: 0, duration: 0.24, ease: 'power2.out' },
    );
    return () => gsap.killTweensOf(detail);
  }, [activeFeatureIndex, featuresExpanded, isSmallScreen]);

  useEffect(() => {
    const orbit = featureOrbitRef.current;
    const ring = orbit?.querySelector('.sp-feature-orbit-ring');
    if (!featuresExpanded || !ring || isSmallScreen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const duration = Number.parseFloat(window.getComputedStyle(ring).animationDuration) * 1000;
    if (!duration) return undefined;

    const [ringAnimation] = ring.getAnimations();
    if (!ringAnimation) return undefined;

    let frame = 0;
    let lastIndex = -1;
    const followOrbit = () => {
      const currentTime = ringAnimation.currentTime;
      if (currentTime === null) {
        frame = window.requestAnimationFrame(followOrbit);
        return;
      }

      const elapsed = Number(currentTime) % duration;
      const nextIndex = Math.floor((elapsed / duration) * featureCards.length);
      if (nextIndex !== lastIndex) {
        lastIndex = nextIndex;
        setActiveFeatureIndex(nextIndex);
      }
      frame = window.requestAnimationFrame(followOrbit);
    };

    followOrbit();
    return () => window.cancelAnimationFrame(frame);
  }, [featuresExpanded, isSmallScreen]);

  useEffect(() => {
    if (
      !featuresExpanded
      || !isSmallScreen
      || !isFeatureSectionVisible
      || !isDocumentVisible
      || isFeatureInteracting
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) return undefined;

    const rotationTimer = window.setInterval(() => {
      setActiveFeatureIndex((index) => (index + 1) % featureCards.length);
    }, 4000);
    return () => window.clearInterval(rotationTimer);
  }, [
    featuresExpanded,
    isSmallScreen,
    isFeatureSectionVisible,
    isDocumentVisible,
    isFeatureInteracting,
  ]);

  useEffect(() => {
    if (!featuresExpanded || !isSmallScreen) return;

    const list = featureOrbitRef.current?.querySelector('.sp-feature-node-list');
    const node = list?.querySelector(`.sp-feature-node-${activeFeatureIndex + 1}`);
    if (!list || !node) return;

    const listBounds = list.getBoundingClientRect();
    const nodeBounds = node.getBoundingClientRect();
    if (nodeBounds.left < listBounds.left || nodeBounds.right > listBounds.right) {
      const nextScrollLeft = list.scrollLeft
        + nodeBounds.left
        - listBounds.left
        - (list.clientWidth - nodeBounds.width) / 2;
      list.scrollTo({
        left: nextScrollLeft,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  }, [activeFeatureIndex, featuresExpanded, isSmallScreen]);

  useEffect(() => {
    const site = siteRef.current;
    if (!site || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const context = gsap.context(() => {
      const hero = site.querySelector('.sp-hero');
      const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
      intro
        .fromTo(hero.querySelector('.sp-section-label'),
          { autoAlpha: 0, y: 22 },
          { autoAlpha: 1, y: 0, duration: 0.65 },
          0)
        .fromTo(hero.querySelectorAll('.sp-hero-letter'),
          { autoAlpha: 0, yPercent: 120, rotateX: -75 },
          { autoAlpha: 1, yPercent: 0, rotateX: 0, duration: 0.78, stagger: 0.018 },
          0.08)
        .fromTo(hero.querySelector('.sp-hero-description'),
          { autoAlpha: 0, y: 24 },
          { autoAlpha: 1, y: 0, duration: 0.65 },
          0.52)
        .fromTo(hero.querySelectorAll('.sp-hero-actions .sp-button'),
          { autoAlpha: 0, y: 18 },
          { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.12 },
          0.68)
        .fromTo(hero.querySelectorAll('.sp-hero-benefits span'),
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.48, stagger: 0.07 },
          0.86);
    }, site);

    return () => context.revert();
  }, []);

  useEffect(() => {
    const refreshFrame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(refreshFrame);
  }, [lightTheme]);

  useEffect(() => {
    const video = walkthroughVideoRef.current;
    const section = video?.closest('#walkthrough');
    if (!video || !section) return undefined;

    const observer = new IntersectionObserver(([entry]) => {
      setIsWalkthroughVisible(entry.isIntersecting);
    }, { threshold: 0.1 });

    observer.observe(section);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, []);

  useEffect(() => {
    const video = walkthroughVideoRef.current;
    if (!video) return undefined;
    if (!isWalkthroughVisible) {
      video.pause();
      return undefined;
    }

    video.play().catch((error) => {
      if (error.name === 'NotAllowedError') {
        video.muted = true;
        setIsWalkthroughMuted(true);
        video.play().catch((mutedError) => {
          if (mutedError.name !== 'AbortError') {
            console.error('Unable to autoplay the muted StudyPulse walkthrough video.', mutedError);
            setWalkthroughMessage('The walkthrough could not start automatically.');
          }
        });
        setWalkthroughMessage('Autoplay is muted by your browser. Use the speaker button to enable sound.');
      } else if (error.name !== 'AbortError') {
        console.error('Unable to play the StudyPulse walkthrough video.', error);
        setWalkthroughMessage('The walkthrough could not start automatically.');
      }
    });

    return undefined;
  }, [isWalkthroughVisible]);

  useEffect(() => {
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute('content', lightTheme ? '#F5F7FA' : '#08090B');
  }, [lightTheme]);

  useEffect(() => {
    const site = siteRef.current;
    if (!site || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    site.classList.add('sp-motion-ready');
    const context = gsap.context(() => {
      const animateOnEnter = (trigger, targets, stagger = 0) => {
        if (!targets.length) return;
        gsap.set(targets, {
          autoAlpha: 0,
          y: 44,
          rotateX: 5,
          transformPerspective: 900,
          transformOrigin: '50% 100%',
        });
        const entrance = gsap.to(targets, {
          autoAlpha: 1,
          y: 0,
          rotateX: 0,
          duration: 0.82,
          stagger,
          ease: 'power3.out',
          paused: true,
          clearProps: 'opacity,visibility,transform',
        });
        ScrollTrigger.create({
          trigger,
          start: 'top 88%',
          once: true,
          onEnter: () => {
            trigger.classList.add('is-visible');
            const curtainSection = trigger.closest('.sp-why-section');
            if (curtainSection) curtainSection.classList.add('is-visible');
            entrance.play();
          },
        });
      };

      site.querySelectorAll('[data-reveal]').forEach((target) => {
        animateOnEnter(target, [target]);
      });
      site.querySelectorAll('[data-reveal-group]').forEach((group) => {
        animateOnEnter(group, Array.from(group.children), 0.09);
      });
    }, site);

    return () => {
      context.revert();
      site.classList.remove('sp-motion-ready');
      site.querySelectorAll('.is-visible').forEach((target) => target.classList.remove('is-visible'));
    };
  }, []);

  useEffect(() => {
    const stepsContainer = howStepsRef.current;
    if (!stepsContainer || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const stepsSection = stepsContainer.closest('.sp-how-section');
    const progress = stepsContainer.querySelector('.sp-steps-progress');
    const items = Array.from(stepsContainer.querySelectorAll('.sp-step'));
    if (!stepsSection || !progress || items.length === 0) return undefined;

    const vertical = window.matchMedia('(max-width: 420px)').matches;
    const progressScale = vertical ? 'scaleY' : 'scaleX';
    const sequenceItems = items;
    const containerBounds = stepsContainer.getBoundingClientRect();
    const progressTargets = sequenceItems.map((item) => {
      const bounds = item.querySelector('.sp-step-number').getBoundingClientRect();
      const position = vertical
        ? (bounds.top + bounds.height / 2 - containerBounds.top) / containerBounds.height
        : (bounds.left + bounds.width / 2 - containerBounds.left) / containerBounds.width;
      return Math.max(0, Math.min(1, position));
    });
    const context = gsap.context(() => {
      stepsContainer.classList.add('is-animating');
      gsap.set(progress, {
        [progressScale]: 0,
        transformOrigin: vertical ? 'center top' : 'left center',
      });

      const timeline = gsap.timeline({ paused: true });
      sequenceItems.forEach((item, index) => {
        const number = item.querySelector('.sp-step-number');
        const card = item.querySelector('.sp-step-card');
        gsap.set(number, { autoAlpha: 0, y: 14, scale: 0.72 });
        gsap.set(card, { autoAlpha: 0, y: 22 });

        timeline
          .to(progress, {
            [progressScale]: progressTargets[index],
            duration: 0.32,
            ease: 'power2.inOut',
          }, index === 0 ? 0 : undefined)
          .to(number, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.36,
            ease: 'back.out(1.7)',
          }, '<')
          .to(card, {
            autoAlpha: 1,
            y: 0,
            duration: 0.46,
            ease: 'power3.out',
          }, '>-0.06');
      });
      timeline.eventCallback('onComplete', () => stepsContainer.classList.remove('is-animating'));

      ScrollTrigger.create({
        trigger: stepsContainer,
        start: 'top center',
        once: true,
        onEnter: () => timeline.play(),
      });
    }, stepsSection);

    return () => {
      context.revert();
      stepsContainer.classList.remove('is-animating');
    };
  }, []);

  return (
    <div ref={siteRef} className={`sp-site ${lightTheme ? 'light-theme' : ''}`}>
      <header className="sp-site-header">
        <div className="sp-container sp-nav">
          <Brand />
          <nav id="sp-mobile-navigation" className={`sp-nav-links ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
            {navigation.map(([label, href]) => (
              <a key={label} href={href} onClick={closeMenu}>{label}</a>
            ))}
          </nav>
          <div className="sp-nav-actions">
            <button
              className="sp-theme-toggle"
              type="button"
              onClick={() => setLightTheme((value) => !value)}
              aria-label={`Switch to ${lightTheme ? 'dark' : 'light'} theme`}
              title={`Switch to ${lightTheme ? 'dark' : 'light'} theme`}
            >
              {lightTheme ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <a className="sp-button sp-button-small" href="#tools">Add to Chrome <ArrowRight size={14} /></a>
            <button
              className="sp-menu-toggle"
              type="button"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="sp-mobile-navigation"
              onClick={() => setMenuOpen((value) => !value)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="sp-hero" id="home">
          <FluidInkField />
          <div className="sp-hero-copy" data-reveal="hero-copy">
            <SectionLabel>Your intelligent learning companion</SectionLabel>
            <h1 className="sp-hero-title" aria-label="Understand anything.">
              <span className="sp-hero-line">
                <HeroWord text="Understand" delay={120} />
              </span>
              <span className="sp-hero-line">
                <HeroWord text="anything." delay={350} />
              </span>
            </h1>
            <p className="sp-hero-description sp-scroll-phrase">
              <span className="sp-scroll-word">Meet</span>{' '}
              <span className="sp-scroll-word">StudyPulse</span>{' '}
              <span className="sp-scroll-word">—</span>{' '}
              <span className="sp-scroll-word">your</span>{' '}
              <span className="sp-scroll-word">intelligent</span>{' '}
              <span className="sp-scroll-word">learning</span>{' '}
              <span className="sp-scroll-word">companion</span>{' '}
              <span className="sp-scroll-word">that</span>{' '}
              <span className="sp-scroll-word">helps</span>{' '}
              <span className="sp-scroll-word">you</span>{' '}
              <span className="sp-scroll-word">explore</span>{' '}
              <span className="sp-scroll-word">questions,</span>{' '}
              <span className="sp-scroll-word">understand</span>{' '}
              <span className="sp-scroll-word">concepts,</span>{' '}
              <span className="sp-scroll-word">and</span>{' '}
              <span className="sp-scroll-word">learn</span>{' '}
              <span className="sp-scroll-word">with</span>{' '}
              <span className="sp-scroll-word">confidence.</span>
            </p>
            <div className="sp-hero-actions">
              <a className="sp-button" href="#tools">Explore StudyPulse <ArrowRight size={16} /></a>
              <a className="sp-button sp-button-secondary" href="#walkthrough"><Play size={15} /> See how it works</a>
            </div>
            <div className="sp-hero-benefits">
              <span><Zap size={16} /> Intelligent question analysis</span>
              <span><BookOpen size={16} /> Clear explanations</span>
              <span><Star size={16} /> Smarter revision</span>
            </div>
            <a className="sp-hero-scroll-cue" href="#what-is-studypulse">
              <span>Scroll to explore</span><ArrowDown size={14} />
            </a>
          </div>
        </section>

        <section className="sp-study-intro" id="what-is-studypulse" aria-label="What is StudyPulse?">
          <div className="sp-study-intro-pin">
            <div className="sp-study-intro-content sp-container">
              <SectionLabel>What is StudyPulse?</SectionLabel>
              <p className="sp-study-intro-copy">
                StudyPulse makes learning{' '}
                <span className="sp-study-intro-stack sp-study-intro-stack-main">
                  <span className="sp-study-intro-chip sp-study-intro-chip-primary">clearer,</span>
                  <span className="sp-study-intro-chip sp-study-intro-chip-lilac">smarter,</span>
                  <span className="sp-study-intro-chip sp-study-intro-chip-mint">and more engaging</span>
                </span>
                {' — bringing your '}
                <span className="sp-study-intro-stack sp-study-intro-stack-tools">
                  <span className="sp-study-intro-chip sp-study-intro-chip-primary">questions,</span>
                  <span className="sp-study-intro-chip sp-study-intro-chip-lilac">notes,</span>
                  <span className="sp-study-intro-chip sp-study-intro-chip-mint">flashcards,</span>
                  <span className="sp-study-intro-chip sp-study-intro-chip-primary">and quizzes</span>
                </span>
                {' into '}
                <span className="sp-study-intro-chip sp-study-intro-chip-coral">one simple study flow</span>
                {' that helps you build '}
                <span className="sp-study-intro-chip sp-study-intro-chip-mint">lasting confidence</span>
                {' day by day.'}
              </p>
            </div>
            <span className="sp-study-intro-scroll">Scroll to explore <ArrowDown size={14} /></span>
          </div>
        </section>

        <section className="sp-highlight-bar sp-container" aria-label="StudyPulse highlights" data-reveal>
          {highlights.map(({ icon: Icon, label }) => (
            <div className="sp-highlight" key={label}><Icon size={19} /><span>{label}</span></div>
          ))}
        </section>

        <section className="sp-walkthrough-section sp-container" id="walkthrough">
          <div className="sp-walkthrough-heading" data-reveal>
            <SectionLabel>Guided walkthrough</SectionLabel>
            <h2>See StudyPulse <span>in action.</span></h2>
            <p>Watch how to use the extension and explore its study tools. The video starts automatically when it comes into view.</p>
          </div>
          <div className="sp-walkthrough-frame">
            <video
              ref={walkthroughVideoRef}
              autoPlay={isWalkthroughVisible}
              playsInline
              preload="metadata"
              aria-label="StudyPulse extension walkthrough"
              onPlay={() => {
                if (!isWalkthroughMuted) setWalkthroughMessage('');
              }}
            >
              <source src={walkthroughVideoUrl} type="video/mp4" />
              Your browser does not support video playback.
            </video>
            <button
              className="sp-walkthrough-sound"
              type="button"
              aria-label={isWalkthroughMuted ? 'Enable walkthrough sound' : 'Mute walkthrough'}
              title={isWalkthroughMuted ? 'Enable sound' : 'Mute sound'}
              onClick={() => {
                const video = walkthroughVideoRef.current;
                if (!video) return;
                video.muted = !video.muted;
                setIsWalkthroughMuted(video.muted);
                setWalkthroughMessage(video.muted ? 'Walkthrough sound is muted.' : '');
              }}
            >
              {isWalkthroughMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>
          </div>
          <p className="sp-walkthrough-status" role="status" aria-live="polite">
            {walkthroughMessage}
          </p>
        </section>

        <section className="sp-section sp-container sp-feature-section" id="features" ref={featureSectionRef}>
          <div className="sp-section-heading" data-reveal>
            <SectionLabel>Main features</SectionLabel>
            <h2>More than just an <span>answer.</span></h2>
          </div>
          {!featuresExpanded ? (
            <button
              ref={featureOpenRef}
              className="sp-feature-open"
              type="button"
              onClick={expandFeatures}
            >
              Explore features <Plus size={16} aria-hidden="true" />
            </button>
          ) : (
            <div
              className="sp-feature-orbit"
              ref={featureOrbitRef}
              onPointerEnter={() => setIsFeatureInteracting(true)}
              onPointerLeave={() => setIsFeatureInteracting(false)}
              onFocusCapture={() => setIsFeatureInteracting(true)}
              onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setIsFeatureInteracting(false);
              }}
            >
              <div className="sp-feature-orbit-ring" aria-hidden="true" />
              <div className="sp-feature-detail" ref={featureDetailRef} aria-live="polite">
                <span>FEATURE {String(activeFeatureIndex + 1).padStart(2, '0')} / 06</span>
                <div className="sp-feature-detail-mobile-icon" aria-hidden="true">
                  <ActiveFeatureIcon size={22} />
                </div>
                <h3>{featureCards[activeFeatureIndex].title}</h3>
                <p>{featureCards[activeFeatureIndex].text}</p>
                <a href={featureCards[activeFeatureIndex].href}>
                  Explore this feature <ArrowUpRight size={14} />
                </a>
              </div>
              <span className="sp-feature-node-list-label">SELECT A FEATURE</span>
              <div className="sp-feature-node-list" role="group" aria-label="Select a feature">
                {featureCards.map(({ icon: Icon, title }, index) => (
                  <button
                    className={`sp-feature-node${activeFeatureIndex === index ? ' is-active' : ''} sp-feature-node-${index + 1}`}
                    type="button"
                    aria-label={title}
                    aria-pressed={activeFeatureIndex === index}
                    title={title}
                    key={title}
                    onClick={() => setActiveFeatureIndex(index)}
                  >
                    <Icon size={20} aria-hidden="true" />
                    <span className="sp-feature-node-index">{String(index + 1).padStart(2, '0')}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <span className="sp-feature-cursor" ref={featureCursorRef} aria-hidden="true">
            <svg viewBox="0 0 24 30" focusable="false">
              <path d="M3 2.5v20l5.2-5 3.6 8 3.1-1.5-3.6-7.7 8-.5L3 2.5Z" />
            </svg>
          </span>
        </section>

        <section className="sp-section sp-container" id="tools">
          <div className="sp-section-heading" data-reveal>
            <SectionLabel>Your entire learning toolkit</SectionLabel>
            <h2>Everything you need, in <span>one place.</span></h2>
          </div>
          <div className="sp-tool-grid" data-reveal-group>
            {studyTools.map(({ icon: Icon, title, screen }) => (
              <a
                className="sp-tool-card sp-neu-raised"
                href="#learning-experience"
                key={title}
                onClick={() => setActiveScreen(screen)}
              >
                <Icon size={22} />
                <span>{title}</span>
                <ArrowUpRight className="sp-tool-arrow" size={13} />
              </a>
            ))}
          </div>
        </section>

        <section className="sp-section sp-container sp-experience" id="learning-experience">
          <div className="sp-experience-preview" data-reveal>
            <ExtensionScreenPreview activeScreen={activeScreen} setActiveScreen={setActiveScreen} />
          </div>
          <div className="sp-experience-copy" data-reveal>
            <SectionLabel>Explore the extension</SectionLabel>
            <h2>One workspace.<br />Every study <span>tool.</span></h2>
            <p>See how each tool fits into your learning flow. Choose a screen preview to explore Chat, Writing, Corrections, Summaries, and Notes.</p>
            <ul>
              <li><Check size={15} /> Ask questions with page context</li>
              <li><Check size={15} /> Improve writing and understand changes</li>
              <li><Check size={15} /> Summarise material and save notes</li>
            </ul>
          </div>
        </section>

        <section className="sp-section sp-container sp-how-section" id="how-it-works">
          <div className="sp-section-intro" data-reveal>
            <SectionLabel>How it works</SectionLabel>
            <h2>From question<br />to <span>understanding.</span></h2>
            <p>A simple, connected path from your question to a clearer explanation.</p>
          </div>
          <div className="sp-steps" ref={howStepsRef}>
            <span className="sp-steps-progress" aria-hidden="true" />
            {steps.map(({ number, icon: Icon, title, text }) => (
              <article className="sp-step" key={number}>
                <span className="sp-step-number">{number}</span>
                <div className="sp-step-card">
                  <Icon size={23} />
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="sp-section sp-container sp-usecases-section" id="use-cases">
          <div className="sp-section-heading" data-reveal>
            <SectionLabel>Use cases</SectionLabel>
            <h2>Made for every <span>learner.</span></h2>
            <p>One study companion, shaped around the way you learn.</p>
          </div>
          <div className="sp-usecase-explorer" data-reveal>
            <div
              className="sp-usecase-list-frame"
              onPointerEnter={(event) => {
                if (event.pointerType === 'touch') return;
                useCaseScrollDirectionRef.current = 1;
                setIsUseCaseInteracting(true);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType !== 'touch') setIsUseCaseInteracting(false);
              }}
              onFocusCapture={() => {
                useCaseScrollDirectionRef.current = 1;
                setIsUseCaseInteracting(true);
              }}
              onBlurCapture={() => setIsUseCaseInteracting(false)}
              onTouchStart={() => {
                useCaseScrollDirectionRef.current = 1;
                setIsUseCaseInteracting(true);
              }}
              onTouchEnd={() => setIsUseCaseInteracting(false)}
              onTouchCancel={() => setIsUseCaseInteracting(false)}
            >
              <div
                className="sp-usecase-list"
                ref={useCaseListRef}
                role="region"
                aria-label={isSmallScreen ? 'Choose a learner use case' : 'Scroll through learner use cases'}
                tabIndex={0}
              >
                <ol>
                  {useCases.map(({ icon: Icon, title }, index) => (
                    <li
                      className="sp-usecase-item"
                      data-use-case-index={index}
                      data-active={index === activeUseCaseIndex}
                      key={title}
                    >
                      <button
                        type="button"
                        aria-current={index === activeUseCaseIndex ? 'true' : undefined}
                        onClick={() => scrollToUseCase(index)}
                      >
                        <Icon size={19} aria-hidden="true" />
                        <span>{title}</span>
                        <ArrowRight className="sp-usecase-item-arrow" size={16} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
              <span className="sp-usecase-center-marker" aria-hidden="true" />
            </div>
            <aside className="sp-usecase-detail" aria-labelledby="sp-usecase-detail-title">
              <span className="sp-usecase-detail-label">IN FOCUS</span>
              <div className="sp-usecase-detail-content" key={activeUseCaseIndex}>
                <span className="sp-usecase-detail-icon" aria-hidden="true">
                  <ActiveUseCaseIcon size={25} />
                </span>
                <h3 id="sp-usecase-detail-title">{activeUseCase.title}</h3>
                <p>{activeUseCase.description}</p>
              </div>
            </aside>
          </div>
        </section>

        <section className="sp-section sp-why-section">
          <div className="sp-container sp-why-inner">
            <div className="sp-why-copy" data-reveal>
              <div className="sp-why-heading">
                <SectionLabel>Why StudyPulse</SectionLabel>
                <h2 className="sp-scroll-phrase">
                  <span className="sp-scroll-word">Designed</span>{' '}
                  <span className="sp-scroll-word">around</span><br />
                  <span className="sp-scroll-word">the</span>{' '}
                  <span className="sp-scroll-word">way</span>{' '}
                  <span className="sp-scroll-word">you</span>{' '}
                  <span className="sp-scroll-word">learn.</span>
                </h2>
              </div>
              <p>A smarter, simpler, more powerful learning companion.</p>
            </div>
            <div className="sp-principles" data-reveal-group aria-label="StudyPulse design principles">
              {principles.map(({ icon: Icon, title }, index) => (
                <article className="sp-principle" key={title}>
                  <span className="sp-principle-index">0{index + 1} / 05</span>
                  <span className="sp-principle-icon"><Icon size={22} aria-hidden="true" /></span>
                  <span className="sp-principle-title">{title}</span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="sp-section sp-container sp-plans-faq">
          <div className="sp-plans" id="pricing" data-reveal>
            <SectionLabel>Pricing</SectionLabel>
            <h2>Choose the plan<br />that fits <span>you.</span></h2>
            <p>Plan details are coming soon.</p>
            <div className="sp-plan-grid" data-reveal-group>
              {['Free', 'Pro', 'Premium'].map((plan, index) => (
                <article className={`sp-plan-card sp-neu-raised ${index === 1 ? 'is-popular' : ''}`} key={plan}>
                  {index === 1 && <span className="sp-plan-badge">Most popular</span>}
                  <h3>{plan}</h3>
                  <p>Plan details coming soon.</p>
                  <a className={`sp-button ${index !== 1 ? 'sp-button-secondary' : ''}`} href="#tools">Explore tools</a>
                </article>
              ))}
            </div>
          </div>
          <div className="sp-faq" id="faq" data-reveal>
            <SectionLabel>FAQ</SectionLabel>
            <h2>Got questions?<br /><span>We’ve got answers.</span></h2>
            <div className="sp-faq-list" data-reveal-group>
              {questions.map(({ question, answer }) => (
                <details className="sp-faq-item" key={question}>
                  <summary>{question}<ChevronDown size={15} /></summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="sp-team-section sp-container" id="about">
          <div className="sp-team-message" data-reveal>
            <SectionLabel>Built with purpose</SectionLabel>
            <h2>Technology shaped<br />around <span>people.</span></h2>
            <p>Behind StudyPulse is Team MORAI, a digital innovation and technology team focused on creating meaningful digital experiences. We bring together design, development, and creative thinking to turn ideas into practical digital products. Our goal is to build technology that solves real problems and makes everyday digital experiences better.</p>
          </div>
          <div className="sp-team-brand" data-reveal>
            <img
              className="sp-team-logo"
              src={lightTheme
                ? '/Futuristic%20MORAI%20Blue%20Gradient%20Logo.png'
                : '/Blue%20Futuristic%20MORAI%20Tech%20Logo.png'}
              alt={lightTheme ? 'MORAI' : 'MORAI Tech'}
            />
            <ol className="sp-team-process" data-reveal-group>
              <li className="sp-team-process-step">
                <span className="sp-team-process-index">01</span>
                <span className="sp-team-process-icon"><PenLine size={17} aria-hidden="true" /></span>
                <strong>Design</strong>
                <span className="sp-team-process-caption">Human-first</span>
              </li>
              <li className="sp-team-process-step">
                <span className="sp-team-process-index">02</span>
                <span className="sp-team-process-icon"><Zap size={17} aria-hidden="true" /></span>
                <strong>Development</strong>
                <span className="sp-team-process-caption">Built to scale</span>
              </li>
              <li className="sp-team-process-step">
                <span className="sp-team-process-index">03</span>
                <span className="sp-team-process-icon"><Sparkles size={17} aria-hidden="true" /></span>
                <strong>Innovation</strong>
                <span className="sp-team-process-caption">Future-ready</span>
              </li>
            </ol>
            <a href="#home">Meet the StudyPulse team <ArrowUpRight size={14} /></a>
          </div>
        </section>

        <section className="sp-bottom-cta sp-container" data-reveal>
          <div className="sp-bottom-cta-copy">
            <span className="sp-bottom-cta-eyebrow"><Sparkles size={14} aria-hidden="true" /> Ready to learn smarter?</span>
            <h2>Your next step towards <span>smarter learning</span> starts here.</h2>
            <p>Explore a more connected way to understand questions, discover ideas, and learn with confidence.</p>
          </div>
          <a className="sp-button" href="#tools">Add to Chrome <ArrowRight size={15} /></a>
        </section>
      </main>

      <footer className="sp-footer">
        <div className="sp-footer-inner sp-container">
          <div className="sp-footer-top" data-reveal>
            <div className="sp-footer-brand"><Brand /><p>Understand. Learn. Grow.</p></div>
            <div className="sp-footer-column"><strong>Product</strong><a href="#features">Features</a><a href="#pricing">Pricing</a><a href="#about">About</a></div>
            <div className="sp-footer-column"><strong>Resources</strong><a href="#faq">FAQ</a><a href="#walkthrough">How it works</a><a href="#tools">Study tools</a></div>
            <div className="sp-footer-column"><strong>Company</strong><a href="#about">Team MORAI</a><a href="#about">Contact</a></div>
          </div>
          <div className="sp-footer-bottom">
            <span>© {new Date().getFullYear()} StudyPulse. All rights reserved.</span>
            <span>Designed and developed with care by <strong>Team MORAI.</strong></span>
            <a href="#home"><ArrowDown className="sp-back-to-top" size={14} /> Back to top</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
