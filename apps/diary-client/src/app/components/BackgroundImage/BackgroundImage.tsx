import { ReactNode } from 'react';

function BackGroundImage({ imageUrl, children }: { imageUrl: string; children?: ReactNode }) {
  return (
    <div
      css={{
        backgroundImage: `url(${imageUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        width: '100%',
        height: '100%',
      }}
    >
      {children}
    </div>
  );
}

export { BackGroundImage };
