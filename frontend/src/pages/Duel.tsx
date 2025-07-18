import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Title } from '../components/Title';
import { AuthContext } from '../context';

const RandomDuel = () => {
    const navigate = useNavigate();
    const auth = useContext(AuthContext);

    // 認証されていない場合はホームにリダイレクト
    useEffect(() => {
        if (!auth?.isAuthenticated) {
            navigate('/');
        }
    }, [auth?.isAuthenticated, navigate]);

    return (
        <div className="flex flex-col justify-center items-center h-screen">
            <Title text="超越Pong" />
        </div>
    )
}

export default RandomDuel;