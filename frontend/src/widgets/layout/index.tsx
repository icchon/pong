import { Outlet } from "react-router-dom";
import { useUser } from "../../app/model/UserContext";
import { UserProfile } from "../user-profile/index"; // Import UserProfile

const LeftSidebar = () => {
	return (
		<div className="left-sidebar">
		</div>
	);
};

const RightSidebar = () => {
	const { user, isLoading, error } = useUser();

	const renderContent = () => {
		if (isLoading) {
			return <p>Loading user...</p>;
		}
		if (error) {
			return <p>Error: {error}</p>;
		}
		if (user) {
			return (
				<>
					<UserProfile name={user.name} userId={user.user_id} />
				</>
			);
		}
	};

	return (
		<div className="right-sidebar">
			{renderContent()}
		</div>
	);
};

export const Layout = () => {
	return (
		<div className="layout-container flex">
			<aside className="flex-2 w-64 border-r border-[var(--primary)]">
				<LeftSidebar />
			</aside>
			<main className="flex-4">
				<Outlet />
			</main>
			<aside className="flex-2 w-64 border-l border-[var(--primary)]">
				<RightSidebar />
			</aside>
		</div>
	);
};
