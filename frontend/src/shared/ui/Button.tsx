export type ButtonProps = {
    text: string
    onClick: () => void
    variant?: "primary" | "secondary" | "ghost"
    disabled?: boolean
    icon?: React.ReactNode
}

export const Button = ({ text, onClick, variant = "primary", disabled = false, icon }: ButtonProps) => {
    const baseClasses = "text-black rounded-md items-center flex justify-center text-base";
    const variantClasses = {
        primary: "bg-gray-300 hover:bg-gray-400 shadow py-2 px-8 text-lg",
        secondary: "bg-gray-300 hover:bg-gray-400 shadow w-12 h-12",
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