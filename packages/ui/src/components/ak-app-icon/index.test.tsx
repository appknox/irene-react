import { faker } from '@faker-js/faker';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AkAppIcon } from '@irene/ui/ak-app-icon';

const placeholder = () =>
  document.querySelector<HTMLElement>('[data-test-ak-app-icon-placeholder]');

describe('AkAppIcon', () => {
  it('shows the image with its alt text', () => {
    const src = faker.image.url();
    const alt = faker.commerce.productName();

    render(<AkAppIcon src={src} alt={alt} className="size-8" />);

    expect(screen.getByRole('img', { name: alt })).toHaveAttribute('src', src);
    expect(placeholder()).not.toBeInTheDocument();
  });

  it('shows the placeholder when there is no src', () => {
    const alt = faker.commerce.productName();

    render(<AkAppIcon src="" alt={alt} className="size-8" />);

    expect(screen.queryByRole('img', { name: alt })).not.toBeInTheDocument();
    expect(placeholder()).toBeInTheDocument();
  });

  it('shows the placeholder once the image fails to load', () => {
    const alt = faker.commerce.productName();

    render(<AkAppIcon src={faker.image.url()} alt={alt} />);

    fireEvent.error(screen.getByRole('img', { name: alt }));

    expect(screen.queryByRole('img', { name: alt })).not.toBeInTheDocument();
    expect(placeholder()).toBeInTheDocument();
  });

  it('tries a new src after the previous one failed', () => {
    const alt = faker.commerce.productName();
    const next = faker.image.url();
    const { rerender } = render(<AkAppIcon src={faker.image.url()} alt={alt} />);

    fireEvent.error(screen.getByRole('img', { name: alt }));
    rerender(<AkAppIcon src={next} alt={alt} />);

    expect(screen.getByRole('img', { name: alt })).toHaveAttribute('src', next);
  });

  it('hides the placeholder from assistive tech when the icon is decorative', () => {
    render(<AkAppIcon src="" alt="" />);

    expect(placeholder()).toHaveAttribute('aria-hidden', 'true');
  });

  it('leaves the placeholder exposed when the icon is named', () => {
    render(<AkAppIcon src="" alt={faker.commerce.productName()} />);

    expect(placeholder()).not.toHaveAttribute('aria-hidden');
  });

  it('cuts the image and the placeholder to the shape given', () => {
    const alt = faker.commerce.productName();
    const { rerender } = render(<AkAppIcon src={faker.image.url()} alt={alt} shape="round" />);

    expect(screen.getByRole('img', { name: alt })).toHaveClass('rounded-full');

    rerender(<AkAppIcon src="" alt={alt} shape="round" />);

    expect(placeholder()).toHaveClass('rounded-full');
  });

  it('applies the placeholder class name to the placeholder alone', () => {
    const alt = faker.commerce.productName();

    const { rerender } = render(
      <AkAppIcon src={faker.image.url()} alt={alt} placeholderClassName="p-2" />
    );

    expect(screen.getByRole('img', { name: alt })).not.toHaveClass('p-2');

    rerender(<AkAppIcon src="" alt={alt} placeholderClassName="p-2" />);

    expect(placeholder()).toHaveClass('p-2');
  });

  it('passes any other image attribute through', () => {
    const alt = faker.commerce.productName();

    render(<AkAppIcon src={faker.image.url()} alt={alt} loading="lazy" />);

    expect(screen.getByRole('img', { name: alt })).toHaveAttribute('loading', 'lazy');
  });
});
