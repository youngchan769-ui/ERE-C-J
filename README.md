# JigMaster Pro - 도면 자동화 도구

웹 기반 지그 설계 및 도면 자동화 도구입니다.

## 빠른 시작

### 로컬 실행
1. 모든 파일을 다운로드
2. `index.html` 파일을 브라우저로 열기
3. 또는 로컬 서버 실행:
   ```bash
   # Python 3
   python -m http.server 8000
   
   # Node.js (http-server 필요)
   npx http-server
   ```

## 배포하기

### 방법 1: GitHub Pages (추천)

1. **GitHub 저장소 생성**
   - GitHub에 로그인
   - 새 저장소 생성 (Public 또는 Private)

2. **파일 업로드**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/username/repository-name.git
   git push -u origin main
   ```

3. **Pages 활성화**
   - 저장소 Settings > Pages
   - Source: main 브랜치 선택
   - Save 클릭
   - 몇 분 후 `https://username.github.io/repository-name` 접속 가능

4. **커스텀 도메인 연결**
   - Settings > Pages > Custom domain
   - 도메인 입력
   - DNS 설정 (가이드 참조)

### 방법 2: Netlify (드래그 앤 드롭)

1. https://www.netlify.com 접속
2. "Add new site" > "Deploy manually"
3. 프로젝트 폴더 드래그 앤 드롭
4. 자동 배포 완료

### 방법 3: Vercel

1. https://vercel.com 접속
2. GitHub 저장소 연결
3. 자동 배포

## 도메인 구매 및 연결

자세한 내용은 `DEPLOYMENT_GUIDE.md` 파일을 참조하세요.

### 간단 요약
1. 도메인 구매 (가비아, 후이즈, Namecheap 등)
2. 호스팅 서비스 선택 (GitHub Pages, Netlify 등)
3. DNS 설정
4. SSL 인증서 자동 발급 (대부분 자동)

## 기능

- 지그 컴포넌트 설계
- 드래그 앤 드롭 인터페이스
- 실시간 속성 편집
- 프로젝트 저장/불러오기

## 브라우저 지원

- Chrome (권장)
- Firefox
- Edge
- Safari

## 라이선스

이 프로젝트는 자유롭게 사용 가능합니다.


