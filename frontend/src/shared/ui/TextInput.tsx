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
			className="border p-2 rounded-md w-full disabled:bg-gray-300 disabled:cursor-not-allowed"
			placeholder={placeholder}
			value={value}
			onChange={onChange}
			disabled={disabled}
		/>
	);
};
