import { type CSSProperties, useEffect, useState } from 'react';
import type { IconName } from '../lib/icons';
import styles from './BuildPalette.module.css';
import Icon from './Icon';

export interface Build {
	title: string;
	/** What the input types after /build. */
	arg: string;
	description: string;
	hint: string;
	icon: IconName;
}

interface Props {
	builds: Build[];
	/** The positioning line, on the palette's action bar next to the main action. */
	headline: string;
	contactHref: string;
}

const TYPE_MS = 46;
const HOLD_MS = 2600;
/**
 * The row a visitor lands on holds longer: it is read first, and the hero
 * stays still while the rest of the page loads (Lighthouse's Speed Index
 * counts a hero that moves during load as a page not done).
 */
const FIRST_HOLD_MS = 5000;
const NEXT_ROW_MS = 240;
/** How long the palette rests untouched before it types through again. */
const IDLE_MS = 30_000;

/** How long the palette waits before its next step. */
function stepDelay(shown: number, full: number, first: boolean): number {
	if (shown === full) return first ? FIRST_HOLD_MS : HOLD_MS;
	return shown === 0 ? NEXT_ROW_MS : TYPE_MS;
}

/**
 * The hero: a command palette. It types through what he builds, then rests
 * on the first row. Picking a row stops the typing. Left untouched for
 * IDLE_MS, it types through again. No typing under reduced motion.
 * The highlight glides to the picked row and the description swaps in place;
 * both are CSS, driven by the --i index on the list.
 */
export default function BuildPalette({ builds, headline, contactHref }: Props) {
	const [selected, setSelected] = useState(0);
	/** Letters of the argument shown; null means all of them. */
	const [typed, setTyped] = useState<number | null>(null);
	const [typing, setTyping] = useState(true);
	const [motion, setMotion] = useState(true);
	/** Counts picks, so picking the row already shown still restarts the idle wait. */
	const [picks, setPicks] = useState(0);

	useEffect(() => {
		if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		setMotion(false);
		setTyping(false);
	}, []);

	useEffect(() => {
		if (!motion || typing) return undefined;
		const timer = window.setTimeout(() => {
			setSelected((selected + 1) % builds.length);
			setTyped(0);
			setTyping(true);
		}, IDLE_MS);
		return () => window.clearTimeout(timer);
	}, [motion, typing, selected, picks, builds.length]);

	useEffect(() => {
		if (!typing) return undefined;
		const full = builds[selected].arg.length;
		const shown = typed ?? full;
		const timer = window.setTimeout(
			() => {
				if (shown < full) {
					setTyped(shown + 1 === full ? null : shown + 1);
				} else if (selected + 1 === builds.length) {
					setSelected(0);
					setTyping(false);
				} else {
					setSelected(selected + 1);
					setTyped(0);
				}
			},
			stepDelay(shown, full, selected === 0),
		);
		return () => window.clearTimeout(timer);
	}, [typing, selected, typed, builds]);

	const pick = (index: number) => {
		setTyping(false);
		setSelected(index);
		setTyped(null);
		setPicks((count) => count + 1);
	};

	const current = builds[selected];
	const args = builds.map((build) => build.arg);
	const sentence = `I build ${args.slice(0, -1).join(', ')} and ${args.at(-1)}.`;

	return (
		<div className="pal">
			<h1 className={`in ${styles.input}`}>
				<span className="sr">{sentence}</span>
				<span className="in-v" aria-hidden="true">
					<Icon name="chevron" className="pr" />
					<span className="cmd">/build</span>
					<span className="ln2">
						<span className="arg">{typed === null ? current.arg : current.arg.slice(0, typed)}</span>
						<i className="caret blink" />
					</span>
				</span>
			</h1>
			<div className={styles.split}>
				<div className={styles.rows} role="group" aria-label="What I build">
					<div className={styles.list} style={{ '--i': selected, '--n': builds.length } as CSSProperties}>
						<span className={styles.glide} aria-hidden="true" />
						{builds.map((build, index) => (
							<button
								key={build.arg}
								type="button"
								className={index === selected ? `${styles.row} ${styles.on}` : styles.row}
								aria-pressed={index === selected}
								onClick={() => pick(index)}
							>
								<span className={styles.icon} aria-hidden="true">
									<Icon name={build.icon} />
								</span>
								<b>{build.title}</b>
								<span className="sr">: {build.description}</span>
							</button>
						))}
					</div>
				</div>
				<div className={styles.pane}>
					{builds.map((build, index) => (
						<div key={build.arg} className={index === selected ? `${styles.item} ${styles.shown}` : styles.item}>
							<span className="chip">{build.hint}</span>
							<p className={styles.description}>{build.description}</p>
						</div>
					))}
				</div>
			</div>
			<div className={styles.bar}>
				<p className={styles.headline}>{headline}</p>
				<a className="btn" href={contactHref}>
					Contact me
					<span className="key" aria-hidden="true">
						<Icon name="enter" />
					</span>
				</a>
			</div>
		</div>
	);
}
