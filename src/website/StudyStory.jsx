import {
  ArrowRight,
  BrainCircuit,
  Check,
  FileText,
  GraduationCap,
  Layers,
  Languages,
  MessageCircle,
  NotebookPen,
  PenLine,
  Play,
  Sparkles,
} from 'lucide-react';

const tools = [
  { icon: MessageCircle, label: 'AI Chat' },
  { icon: NotebookPen, label: 'Notes' },
  { icon: Layers, label: 'Flashcards' },
  { icon: Play, label: 'Practice Quizzes' },
  { icon: Languages, label: 'Translation' },
  { icon: PenLine, label: 'Writing' },
  { icon: Check, label: 'Grammar' },
  { icon: FileText, label: 'Summaries' },
];

function QuestionVisual() {
  return (
    <div className="sp-story-art sp-story-question-art" aria-hidden="true">
      <span className="sp-story-question-mark">?</span>
      <span className="sp-story-fragment sp-story-fragment-one">Where does the energy go?</span>
      <span className="sp-story-fragment sp-story-fragment-two">CELLULAR RESPIRATION</span>
      <div className="sp-story-question-sheet">
        <span className="sp-story-art-label">A QUESTION TO EXPLORE</span>
        <strong>How do cells turn food into usable energy?</strong>
        <div><i /><i /><i /></div>
      </div>
      <span className="sp-story-orbit sp-story-orbit-one" />
      <span className="sp-story-orbit sp-story-orbit-two" />
    </div>
  );
}

function AnalysisVisual() {
  return (
    <div className="sp-story-art sp-story-analysis-art" aria-hidden="true">
      <div className="sp-story-analysis-window">
        <div className="sp-story-window-heading">
          <span className="sp-story-art-label">QUESTION ANALYSIS</span>
          <span>01 / 04</span>
        </div>
        <strong>Which organelle is responsible for cellular respiration?</strong>
        <div className="sp-story-answer"><span>A</span>Nucleus</div>
        <div className="sp-story-answer is-selected"><span>B</span>Mitochondrion<Check size={14} /></div>
        <div className="sp-story-answer"><span>C</span>Ribosome</div>
        <div className="sp-story-analysis-foot"><Sparkles size={14} /> Suggested answer</div>
      </div>
      <span className="sp-story-analysis-spark"><BrainCircuit size={35} /></span>
      <span className="sp-story-analysis-line" />
    </div>
  );
}

function ExplanationVisual() {
  return (
    <div className="sp-story-art sp-story-explanation-art" aria-hidden="true">
      <svg className="sp-story-connections" viewBox="0 0 520 340" fill="none">
        <path d="M92 166L224 86L367 162L247 262L92 166Z" stroke="currentColor" />
        <path d="M224 86L247 262M367 162L92 166" stroke="currentColor" strokeDasharray="4 7" />
        <circle cx="92" cy="166" r="8" fill="currentColor" />
        <circle cx="224" cy="86" r="8" fill="currentColor" />
        <circle cx="367" cy="162" r="8" fill="currentColor" />
        <circle cx="247" cy="262" r="8" fill="currentColor" />
      </svg>
      <div className="sp-story-concept sp-story-concept-question">Question</div>
      <div className="sp-story-concept sp-story-concept-idea">Key idea</div>
      <div className="sp-story-concept sp-story-concept-why">Why it works</div>
      <div className="sp-story-explanation-note">
        <span className="sp-story-art-label">THE IDEA, CONNECTED</span>
        <strong>Follow the reasoning, not just the result.</strong>
      </div>
    </div>
  );
}

function ToolkitVisual() {
  return (
    <div className="sp-story-art sp-story-toolkit-art" aria-hidden="true">
      <div className="sp-story-toolkit-core">
        <Sparkles size={24} />
        <span>StudyPulse</span>
      </div>
      <div className="sp-story-tool-orbit">
        {tools.map(({ icon: Icon, label }) => (
          <div className="sp-story-tool" key={label}>
            <Icon size={18} />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function OutcomeVisual({ lightTheme }) {
  return (
    <div className="sp-story-art sp-story-outcome-art" aria-hidden="true">
      <div className="sp-story-outcome-mark">
        <img src={lightTheme ? '/studypulse-mark-light.png' : '/studypulse-mark.png'} alt="" />
        <span>StudyPulse</span>
      </div>
      <div className="sp-story-progress-ring"><span>LEARN<br />FORWARD</span></div>
      <div className="sp-story-outcome-path"><i /><i /><i /><i /></div>
      <GraduationCap className="sp-story-outcome-icon" size={38} />
    </div>
  );
}

const scenes = [
  {
    label: 'The question',
    headline: <>Every question starts with <span>curiosity.</span></>,
    description: 'From complex questions to unfamiliar concepts, understanding begins with the right starting point.',
    Visual: QuestionVisual,
  },
  {
    label: 'The intelligence',
    headline: <>Turn questions into <span>understanding.</span></>,
    description: 'StudyPulse analyses questions and helps you explore suggested answers and meaningful explanations.',
    Visual: AnalysisVisual,
  },
  {
    label: 'The explanation',
    headline: <>Don’t just find an answer. <span>Understand why.</span></>,
    description: 'Explore explanations that help make difficult concepts easier to understand.',
    Visual: ExplanationVisual,
  },
  {
    label: 'The toolkit',
    headline: <>One companion. More ways to <span>learn.</span></>,
    description: 'Bring AI Chat, Notes, Flashcards, Quizzes, Translation, Writing, and Summarisation into one study workflow.',
    Visual: ToolkitVisual,
  },
  {
    label: 'The outcome',
    headline: <>Learn smarter. Move forward with <span>confidence.</span></>,
    description: 'Bring your learning workflow together with StudyPulse.',
    Visual: OutcomeVisual,
  },
];

export default function StudyStory({ lightTheme }) {
  return (
    <section className="sp-story" id="story" aria-label="The StudyPulse learning journey">
      <div className="sp-story-container">
        <header className="sp-story-meta">
          <div>
            <span className="sp-story-eyebrow">The StudyPulse journey</span>
            <span className="sp-story-metatext">QUESTION <i /> INSIGHT <i /> UNDERSTANDING</span>
          </div>
          <span className="sp-story-count">5 steps</span>
        </header>

        <div className="sp-story-track">
          {scenes.map(({ label, headline, description, Visual }, index) => (
            <article
              className={`sp-story-scene sp-story-scene-${index + 1}`}
              key={label}
              aria-label={`Step ${index + 1}: ${label}`}
            >
              <div className="sp-story-copy">
                <span className="sp-story-scene-index">0{index + 1} / 05</span>
                <span className="sp-story-scene-label">{label}</span>
                <h2>{headline}</h2>
                <p>{description}</p>
                {index === scenes.length - 1 && (
                  <a className="sp-button sp-story-cta" href="#tools">
                    Explore the toolkit <ArrowRight size={15} />
                  </a>
                )}
              </div>
              <div className="sp-story-visual">
                <Visual lightTheme={lightTheme} />
              </div>
            </article>
          ))}
        </div>

        <footer className="sp-story-footer">
          <a href="#how-it-works">Continue the journey <ArrowRight size={14} /></a>
          <span>SCROLL TO EXPLORE</span>
        </footer>
      </div>
    </section>
  );
}
