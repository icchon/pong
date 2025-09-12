export const TextInput = ({
	placeholder,
	value,
	onChange,
	disabled,
}: {
	placeholder?: string;
	value: string;
	onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
	disabled?: boolean;
}) => {
	return (
		<input
			type="text"
			className="border border-[var(--primary)] bg-[var(--background)] text-[var(--primary)] p-2 rounded-md w-full disabled:bg-[var(--buttonHover)] disabled:cursor-not-allowed"
			placeholder={placeholder}
			value={value}
			onChange={onChange}
			disabled={disabled}
		/>
	);
};
