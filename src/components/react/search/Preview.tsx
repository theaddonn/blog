import type { ReactNode } from 'react';
import { ArrowUpRight, Star } from 'lucide-react';
import { domains, type DomainId } from '@/data/domains';
import {
  excerpt,
  GROUP_HEADINGS,
  hrefOf,
  isExternal,
  isLinked,
  sectionResult,
  type ActionResult,
  type AreaDoc,
  type LinkResult,
  type PageResult,
  type PostDoc,
  type ProjectDoc,
  type Result,
  type SearchSection,
} from '@/lib/search';
import { Highlight } from './Highlight';

/** More about the selected result, beside the list. Hidden on narrow screens. */
export function Preview({ result, terms, onOpen }: { result?: Result; terms: string[]; onOpen: (result: Result) => void }) {
  return <div className="cmd-preview">{result && <PreviewOf result={result} terms={terms} onOpen={onOpen} />}</div>;
}

function PreviewOf({ result, terms, onOpen }: { result: Result; terms: string[]; onOpen: (result: Result) => void }) {
  switch (result.kind) {
    case 'post':
    case 'section':
      return <PostPreview post={result.doc} section={result.section} terms={terms} onOpen={onOpen} />;
    case 'project':
      return <ProjectPreview project={result.doc} terms={terms} />;
    case 'area':
      return <AreaPreview area={result.doc} />;
    default:
      return <PlainPreview result={result} />;
  }
}

/* -------------------------------------------------------------- per result */

interface PostPreviewProps {
  post: PostDoc;
  /** The part of the post the match is in, if it isn't the title. */
  section?: SearchSection;
  terms: string[];
  onOpen: (result: Result) => void;
}

const CONTENTS_LENGTH = 7;

function PostPreview({ post, section, terms, onOpen }: PostPreviewProps) {
  const kind = post.kind.toLowerCase();
  const contents = post.sections.filter(isLinked).slice(0, CONTENTS_LENGTH);
  return (
    <>
      <AreaEyebrow domain={post.domain} />
      <Title>{post.title}</Title>
      <DataLine>
        <span className="font-sans text-xs">{kind}</span> · {post.date} · {post.minutes} min
      </DataLine>
      {section ? <MatchedSection section={section} terms={terms} /> : <Body>{post.text}</Body>}
      {contents.length > 0 && (
        <>
          <p className="mt-5 text-xs text-mute">in this {kind}</p>
          <ul className="mt-1.5 space-y-0.5">
            {contents.map((heading) => (
              <li key={heading.id}>
                <button
                  type="button"
                  className="cmd-toc"
                  data-current={section?.id === heading.id || undefined}
                  onClick={() => onOpen(sectionResult(post, heading))}
                >
                  {heading.heading}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function MatchedSection({ section, terms }: { section: SearchSection; terms: string[] }) {
  return (
    <div className="mt-4 border-l-2 border-line-strong pl-3">
      {section.heading && <p className="text-xs font-medium text-ink">{section.heading}</p>}
      <p className="mt-1 text-sm leading-relaxed text-body">
        <Highlight text={excerpt(section.text, terms, 220)} terms={terms} />
      </p>
    </div>
  );
}

function ProjectPreview({ project, terms }: { project: ProjectDoc; terms: string[] }) {
  return (
    <>
      <AreaEyebrow domain={project.domain} />
      <Title>{project.title}</Title>
      <DataLine>{project.repo}</DataLine>
      <Body>
        <Highlight text={project.text} terms={terms} />
      </Body>
      <p className="mt-5 flex items-center gap-4 font-mono text-2xs text-mute">
        {project.language && <span>{project.language}</span>}
        <span className="inline-flex items-center gap-1">
          <Star size={11} strokeWidth={2.2} /> {project.stars.toLocaleString('en')}
        </span>
      </p>
      <p className="mt-5 inline-flex items-center gap-1 text-xs text-accent">
        open on github <ArrowUpRight size={13} />
      </p>
    </>
  );
}

function AreaPreview({ area }: { area: AreaDoc }) {
  return (
    <>
      <AreaEyebrow domain={area.domain} />
      <Title>{area.title}</Title>
      <ul className="mt-4 space-y-1.5 font-mono text-2xs text-body">
        {area.projects.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      <p className="mt-5 text-xs text-mute">opens that part of the work list</p>
    </>
  );
}

/** Pages, actions and links: not much to say beyond what they are. */
function PlainPreview({ result }: { result: PageResult | ActionResult | LinkResult }) {
  const href = hrefOf(result);
  return (
    <>
      <Eyebrow>{GROUP_HEADINGS[result.kind]}</Eyebrow>
      <Title>{result.title}</Title>
      {href && isExternal(href) && <DataLine className="break-all">{href.replace(/^mailto:/, '')}</DataLine>}
      {result.kind === 'page' && <Body>{result.doc.text}</Body>}
    </>
  );
}

/* ------------------------------------------------------------------- pieces */

function Eyebrow({ domain, children }: { domain?: DomainId; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-xs text-mute" data-domain={domain}>
      {children}
    </p>
  );
}

function AreaEyebrow({ domain }: { domain: DomainId }) {
  return (
    <Eyebrow domain={domain}>
      <span className="swatch" />
      {domains[domain].short.toLowerCase()}
    </Eyebrow>
  );
}

const Title = ({ children }: { children: ReactNode }) => (
  <h3 className="mt-2 text-lg leading-snug font-semibold tracking-tight text-ink">{children}</h3>
);

/** The line of data under a title: date and length, a repository, an address. */
const DataLine = ({ className = '', children }: { className?: string; children: ReactNode }) => (
  <p className={`mt-1.5 font-mono text-2xs text-mute ${className}`}>{children}</p>
);

const Body = ({ children }: { children: ReactNode }) => (
  <p className="mt-4 text-sm leading-relaxed text-body">{children}</p>
);
