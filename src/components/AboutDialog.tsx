import { ExternalLink as ExternalLinkIcon, GitCommitHorizontal, Keyboard } from "lucide-react";
import type { ReactNode } from "react";
import Modal from "./ui/Modal";

interface AboutDialogProps {
	open: boolean;
	onClose: () => void;
}

interface ExternalLinkProps {
	href: string;
	children: ReactNode;
	className?: string;
}

const REPO_URL = "https://github.com/tpbnick/Trivia-Dart";

const ExternalLink = ({ href, children, className = "" }: ExternalLinkProps) => (
	<a
		href={href}
		target="_blank"
		rel="noopener noreferrer"
		className={`link link-primary inline-flex items-center gap-1 ${className}`}
	>
		{children}
	</a>
);

const AboutDialog = ({ open, onClose }: AboutDialogProps) => {
	const gitSha = typeof __GIT_SHA__ !== "undefined" ? __GIT_SHA__ : "dev";
	const buildDate = typeof __BUILD_DATE__ !== "undefined" ? __BUILD_DATE__ : "unknown";

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="About TriviaDart"
			closeLabel="Close about dialog"
			footer={
				<button type="button" onClick={onClose} className="btn btn-primary btn-sm px-5">
					Done
				</button>
			}
		>
			<div className="space-y-4 text-sm leading-relaxed">
				<p>
					Trivia questions provided by{" "}
					<ExternalLink href="https://opentdb.com/">OpenTriviaDB</ExternalLink> and{" "}
					<ExternalLink href="https://the-trivia-api.com/">The Trivia API</ExternalLink> are
					licensed under{" "}
					<ExternalLink href="https://creativecommons.org/licenses/by-nc/4.0/">
						CC BY-NC 4.0
					</ExternalLink>
					.
				</p>

				<p>
					Questions provided by TriviaDart are sourced from the{" "}
					<ExternalLink href="https://github.com/uberspot/OpenTriviaQA">
						OpenTriviaQA dataset
					</ExternalLink>
					, licensed under{" "}
					<ExternalLink href="https://creativecommons.org/licenses/by-sa/4.0/">
						CC BY-SA 4.0
					</ExternalLink>
					.
				</p>

				<div className="rounded-box border border-base-300 bg-base-200/60 p-3.5 space-y-2.5">
					<div className="flex items-center gap-2 font-semibold text-xs uppercase tracking-wide text-base-content/70">
						<Keyboard className="size-4" aria-hidden="true" />
						Keyboard Shortcuts
					</div>
					<div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
						<div className="flex items-center justify-between gap-2">
							<span>Pick answer</span>
							<span>
								<kbd className="kbd kbd-xs">1</kbd>–<kbd className="kbd kbd-xs">4</kbd>
							</span>
						</div>
						<div className="flex items-center justify-between gap-2">
							<span>Next question</span>
							<span>
								<kbd className="kbd kbd-xs">N</kbd> / <kbd className="kbd kbd-xs">Enter</kbd>
							</span>
						</div>
					</div>
				</div>

				<div className="pt-2 text-center space-y-1.5">
					<p>Made with 🤍 by Nick Platt</p>
					<p>
						<ExternalLink href={REPO_URL} className="font-medium">
							View on GitHub
							<ExternalLinkIcon className="size-3.5" aria-hidden="true" />
						</ExternalLink>
					</p>
					<p className="text-xs text-base-content/65">
						Commit:{" "}
						{gitSha !== "dev" ? (
							<ExternalLink href={`${REPO_URL}/commit/${gitSha}`}>
								<GitCommitHorizontal className="size-3.5" aria-hidden="true" />
								{gitSha}
							</ExternalLink>
						) : (
							<span>{gitSha}</span>
						)}{" "}
						· Built {buildDate}
					</p>
				</div>
			</div>
		</Modal>
	);
};

export default AboutDialog;
