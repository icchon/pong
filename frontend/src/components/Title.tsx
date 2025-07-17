type TitleProps = {
  text: string
  size?: string 
}

export function Title({ text, size = 'text-4xl' }: TitleProps) {
  return (
    <div className="bg-gray-300 px-12 py-4 rounded-md shadow-md">
      <h1 className={`${size} font-bold`}>{text}</h1>
    </div>
  )
}


