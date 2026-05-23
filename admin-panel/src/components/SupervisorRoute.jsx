import React, { useContext } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const SupervisorRoute = () => {
    const { user } = useContext(AuthContext);

    // If no user, redirect to login
    if (!user) {
        return <Navigate to="/" replace />;
    }

    // If not supervisor or admin, unauthorized (maybe redirect to employee dash if exists, or login)
    if (user.role !== 'supervisor' && user.role !== 'admin') {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
};

export default SupervisorRoute;
