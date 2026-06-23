import React from 'react';
import Topbar from './Topbar';

interface GenericScreenProps {
    title: string;
    children: React.ReactNode;
}

const GenericScreen = ({ title, children }: GenericScreenProps) => (
    <div className="flex-1 flex flex-col h-full bg-background overflow-hidden">
        <Topbar title={title} />
        <div className="flex-1 p-6 overflow-y-auto custom-scrollbar">
            {children}
        </div>
    </div>
);

export default GenericScreen;
