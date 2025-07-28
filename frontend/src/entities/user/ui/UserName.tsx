export const UserName = ({ name, size="primary" }: { name: string, size: "primary" | "secondary" | "tertiary" }) => {
    const sizeClasses = {
        primary: "text-4xl font-bold",
        secondary: "text-lg",
        tertiary: "", // default
    };
    return (
        <span className={`${sizeClasses[size]}`}>
            {name}
        </span>
    );
};
