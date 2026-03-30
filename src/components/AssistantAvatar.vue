<script setup lang="ts">
defineProps<{
  loading?: boolean
}>()
</script>

<template>
  <div class="assistant-avatar" :class="{ 'assistant-avatar-loading': loading }">
    <img
      class="brand-icon"
      src="https://www.cqsxdb.com/favicon.ico"
      alt="重庆三峡融资担保集团股份有限公司图标"
    />
  </div>
</template>

<style scoped>
.assistant-avatar {
  position: relative;
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border-radius: 14px;
  background: #075a93;
  isolation: isolate;
}

.assistant-avatar::before {
  content: '';
  position: absolute;
  inset: -3px;
  z-index: -1;
  padding: 2px;
  border-radius: 17px;
  opacity: 0;
  background: conic-gradient(
    from 0deg,
    rgba(84, 164, 255, 0.06),
    rgba(84, 164, 255, 0.2),
    rgba(84, 164, 255, 0.96),
    rgba(240, 223, 182, 0.98),
    rgba(84, 164, 255, 0.12)
  );
  transition: opacity 0.2s ease;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
}

.assistant-avatar-loading {
  will-change: transform;
}

.assistant-avatar-loading::before {
  opacity: 1;
  animation: assistant-avatar-spin 1s linear infinite;
}

.brand-icon {
  width: 24px;
  height: 24px;
  display: block;
  object-fit: contain;
}

@keyframes assistant-avatar-spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}
</style>
