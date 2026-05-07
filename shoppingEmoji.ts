@tailwind base;
@tailwind components;
@tailwind utilities;

@import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800&display=swap');

@layer base {
  :root {
    --background: 180 15% 96%;
    --foreground: 190 20% 15%;

    --card: 180 12% 98%;
    --card-foreground: 190 20% 15%;

    --popover: 180 12% 98%;
    --popover-foreground: 190 20% 15%;

    --primary: 191 55% 41%;
    --primary-foreground: 0 0% 100%;

    --secondary: 340 35% 81%;
    --secondary-foreground: 340 40% 35%;

    --muted: 180 12% 91%;
    --muted-foreground: 190 12% 42%;

    --accent: 80 40% 60%;
    --accent-foreground: 90 35% 20%;

    --destructive: 352 60% 50%;
    --destructive-foreground: 0 0% 100%;

    --border: 180 12% 87%;
    --input: 180 12% 87%;
    --ring: 191 55% 41%;

    --radius: 0.75rem;

    --sidebar-background: 180 15% 96%;
    --sidebar-foreground: 190 20% 15%;
    --sidebar-primary: 191 55% 41%;
    --sidebar-primary-foreground: 0 0% 100%;
    --sidebar-accent: 180 12% 91%;
    --sidebar-accent-foreground: 190 20% 15%;
    --sidebar-border: 180 12% 87%;
    --sidebar-ring: 191 55% 41%;

    /* Custom tokens */
    --success: 100 30% 45%;
    --success-foreground: 0 0% 100%;
    --warning: 42 85% 55%;
    --warning-foreground: 35 80% 20%;
    
    /* Pastel palette for highlights */
    --pastel-pink: 340 35% 81%;
    --pastel-mint: 180 30% 82%;
    --pastel-lavender: 260 30% 85%;
    --pastel-peach: 20 55% 82%;
    --pastel-sky: 191 35% 82%;
  }

  .dark {
    --background: 190 15% 9%;
    --foreground: 180 15% 92%;

    --card: 190 14% 12%;
    --card-foreground: 180 15% 92%;

    --popover: 190 14% 12%;
    --popover-foreground: 180 15% 92%;

    --primary: 191 50% 38%;
    --primary-foreground: 0 0% 100%;

    --secondary: 340 25% 28%;
    --secondary-foreground: 340 30% 85%;

    --muted: 190 10% 17%;
    --muted-foreground: 180 10% 58%;

    --accent: 80 30% 32%;
    --accent-foreground: 80 25% 88%;

    --destructive: 352 50% 42%;
    --destructive-foreground: 0 0% 100%;

    --border: 190 10% 20%;
    --input: 190 10% 20%;
    --ring: 191 50% 38%;

    --sidebar-background: 190 15% 9%;
    --sidebar-foreground: 180 15% 92%;
    --sidebar-primary: 191 50% 38%;
    --sidebar-primary-foreground: 0 0% 100%;
    --sidebar-accent: 190 10% 17%;
    --sidebar-accent-foreground: 180 15% 92%;
    --sidebar-border: 190 10% 20%;
    --sidebar-ring: 191 50% 38%;

    --success: 100 25% 38%;
    --success-foreground: 0 0% 100%;
    --warning: 42 65% 42%;
    --warning-foreground: 0 0% 100%;
    
    --pastel-pink: 340 20% 28%;
    --pastel-mint: 180 20% 26%;
    --pastel-lavender: 260 20% 28%;
    --pastel-peach: 20 30% 28%;
    --pastel-sky: 191 25% 28%;
  }
}

@layer base {
  * {
    @apply border-border;
  }

  body {
    @apply bg-background text-foreground font-sans antialiased;
    font-family: 'Nunito', sans-serif;
  }
}

@layer utilities {
  .tab-active {
    @apply bg-primary text-primary-foreground shadow-md shadow-primary/25;
  }
  
  .tab-inactive {
    @apply bg-transparent text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors;
  }

  .card-hover {
    @apply transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5;
  }

  .list-item-done {
    @apply line-through text-muted-foreground opacity-60;
  }

  .safe-bottom {
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }
}
