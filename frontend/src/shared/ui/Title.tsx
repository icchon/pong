export const Title = ({ text, variant = "primary" }: { text: string; variant?: "primary" | "secondary" | "tertiary" }) =>{
    const variantClasses = {
        primary: "text-5xl font-bold px-30 py-6",
        secondary: "text-3xl font-semibold px-20 py-4",
        tertiary: "text-xl font-medium px-10 py-2",
    };

  return (
      <h1 className={`bg-gray-300 rounded-md shadow-md ${variantClasses[variant]}`}>{text}</h1>
  )
}


