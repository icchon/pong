export const TextInput = ({ placeholder, value, onChange }: { placeholder?: string; value: string; onChange: (event: React.ChangeEvent<HTMLInputElement>) => void; }) => {
    return (
        <input
            type="text"
            className="bg-gray-200 border border-gray-300 rounded-md py-1 w-full"
            placeholder={placeholder}
            value={value}
            onChange={onChange}
        />
    );
};
