import { FriendItem } from './FriendItem'

type FriendListProps = {
  title: string
  friends: string[]
}

export function FriendList({ title, friends }: FriendListProps) {
  return (
    <div className="bg-gray-100 p-2 w-48">
      <div className="bg-gray-300 p-2 mb-2 text-center">{title}</div>
      {friends.map((f, i) => (
        <FriendItem key={i} name={f} />
      ))}
    </div>
  )
}

