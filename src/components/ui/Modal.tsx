import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";

interface ModalProps {
	open: boolean;
	onClose: () => void;
	title: string;
	closeLabel: string;
	children: ReactNode;
	footer?: ReactNode;
	overlay?: ReactNode;
}

const Modal = ({ open, onClose, title, closeLabel, children, footer, overlay }: ModalProps) => {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const boxRef = useRef<HTMLDivElement>(null);
	const titleId = useId();

	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		if (open && !dialog.open) {
			dialog.showModal();
			// Focus the dialog box itself instead of the top-right close button
			// so opening by mouse doesn't highlight the X icon while preserving keyboard nav.
			boxRef.current?.focus();
		} else if (!open && dialog.open) {
			dialog.close();
		}
	}, [open]);

	return (
		<dialog ref={dialogRef} className="modal" aria-labelledby={titleId} onClose={onClose}>
			<div
				ref={boxRef}
				tabIndex={-1}
				className="modal-box relative max-h-[90vh] overflow-y-auto border border-base-300 bg-base-100 shadow-2xl focus:outline-none"
			>
				<div className="flex items-center justify-between gap-4 mb-5">
					<h2 id={titleId} className="text-2xl font-bold tracking-tight">
						{title}
					</h2>
					<button
						type="button"
						onClick={onClose}
						className="btn btn-sm btn-circle btn-ghost"
						aria-label={closeLabel}
					>
						<X className="size-4" aria-hidden="true" />
					</button>
				</div>

				<div>{children}</div>

				{footer && <div className="modal-action mt-6 pt-4 border-t border-base-300">{footer}</div>}
			</div>

			<form method="dialog" className="modal-backdrop">
				<button type="submit">close</button>
			</form>

			{overlay}
		</dialog>
	);
};

export default Modal;
