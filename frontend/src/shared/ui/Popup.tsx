import type { ReactNode } from "react";
import { Button } from "./Button";

type PopupButton = {
	label: string;
	onClick: () => void;
	disabled?: boolean;
};

type PopupProps = {
	title: string;
	message?: string;
	onClose: () => void;
	buttons?: PopupButton[];
	children?: ReactNode;
};

export function Popup({ title, message, onClose, buttons, children }: PopupProps) {
	return (
		<div className="bg-[var(--background)] absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 p-4 border-1 rounded-md">
			<div className="flex justify-between items-center mb-4">
				<span className="font-bold">{title}</span>
				<button onClick={onClose} className="text-red-500 font-bold">
					✕
				</button>
			</div>
			{message && <div className="mb-4">{message}</div>}
						{children} {/* children をレンダリングする */}
			{buttons && buttons.length > 0 && (
				<div className="flex flex-col items-center">
					{buttons.map((btn, index) => (
						<Button
                            text={btn.label}
							key={index}
							onClick={btn.onClick}
							disabled={btn.disabled}
						/>
					))}
				</div>
			)}
		</div>
	);
}
