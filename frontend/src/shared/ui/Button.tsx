export type ButtonProps = {
	text: string;
	onClick: () => void;
	variant?: "primary" | "secondary" | "ghost";
	disabled?: boolean;
	icon?: React.ReactNode;
	className?: string;
};

export const Button = ({
	text,
	onClick,
	variant = "primary",
	disabled = false,
	icon,
	className = "",
}: ButtonProps) => {
	const baseClasses =
		"rounded-md items-center flex justify-center text-base my-3 orbitron-400 transition-all duration-300";
	const variantClasses = {
		primary:
			"border-1 hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)] hover:shadow-[0_0_20px_rgba(0,255,136,0.4)] py-2 px-8 text-lg",
		secondary:
			"border-1 hover:text-[var(--secondary)] hover:bg-[var(--buttonHover)] hover:shadow-[0_0_20px_rgba(0,255,136,0.4)] w-12 h-12",
		ghost: "text-sm hover:text-[var(--retro-cyan)]",
	};

	return (
		<button
			className={`${baseClasses} ${variant && variantClasses[variant]} ${className}`}
			onClick={onClick}
			disabled={disabled}
			type="button"
		>
			{icon && <span className="mr-2">{icon}</span>}
			{text}
		</button>
	);
};
