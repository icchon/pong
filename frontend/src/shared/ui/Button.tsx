export type ButtonProps = {
	text: string;
	onClick: () => void;
	variant?: "primary" | "secondary" | "ghost";
	disabled?: boolean;
	icon?: React.ReactNode;
};

export const Button = ({
	text,
	onClick,
	variant = "primary",
	disabled = false,
	icon,
}: ButtonProps) => {
	const baseClasses = "rounded-md items-center flex justify-center text-base my-3 orbitron-400";
	const variantClasses = {
		primary:
			"border-1 hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)] py-2 px-8 text-lg",
		secondary: "border-1 hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)] w-12 h-12",
		ghost: "text-sm",
	};

	return (
		<button
			className={`${baseClasses} ${variant && variantClasses[variant]}`}
			onClick={onClick}
			disabled={disabled}
		>
			{icon && <span className="mr-2">{icon}</span>}
			{text}
		</button>
	);
};
