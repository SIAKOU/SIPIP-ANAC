import { Link } from 'react-router-dom';

const NotFoundPage = () => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center">
      <h1 className="text-9xl font-bold text-primary">404</h1>
      <p className="text-2xl font-semibold mt-4">Page Not Found</p>
      <p className="text-muted-foreground mt-2">
        The page you are looking for does not exist.
      </p>
      <Link to="/" className="mt-6 px-4 py-2 bg-primary text-primary-foreground rounded-md">
        Go to Dashboard
      </Link>
    </div>
  );
};

export default NotFoundPage;
