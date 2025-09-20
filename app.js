// Firebase Configuration (Your actual config)
const firebaseConfig = {
    apiKey: "AIzaSyCgcmtuYck5k3eUzDE-FbWQmrL_D1b3wog",
    authDomain: "assignment-4eb14.firebaseapp.com",
    projectId: "assignment-4eb14",
    storageBucket: "assignment-4eb14.firebasestorage.app",
    messagingSenderId: "380586551771",
    appId: "1:380586551771:web:668240b44e9a84d400dffe",
    measurementId: "G-T4JYE73YDH"
};

// API Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// Global variables
let currentUser = null;
let currentUserType = null;
let currentJobs = [];
let categories = [];
let currentPage = 1;
let totalJobs = 0;
let isLoading = false;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initializing CampusGigs Platform...');
    initializeFirebase();
    setupEventListeners();
    loadInitialData();
    
    // Check if user is already signed in (mock mode)
    checkExistingSession();
});

// Check for existing session
function checkExistingSession() {
    const mockUser = localStorage.getItem('mockUser');
    if (mockUser) {
        currentUser = JSON.parse(mockUser);
        currentUserType = currentUser.userType;
        handleUserSignIn(currentUser);
    }
}

// Initialize Firebase
async function initializeFirebase() {
    try {
        console.log('🔥 Initializing Firebase...');
        window.mockMode = true; // Using mock mode for now
        console.log('📱 Running in mock mode for development');
    } catch (error) {
        console.error('❌ Error initializing Firebase:', error);
        window.mockMode = true;
    }
}

// Setup event listeners
function setupEventListeners() {
    // Auth buttons
    document.getElementById('signInBtn')?.addEventListener('click', showSignInFlow);
    document.getElementById('signUpBtn')?.addEventListener('click', () => showSignUpModal('student'));
    document.getElementById('signOutBtn')?.addEventListener('click', handleSignOut);
    
    // Sign up form
    document.getElementById('signUpForm')?.addEventListener('submit', handleSignUp);
    
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const section = e.currentTarget.dataset.section;
            const userType = e.currentTarget.dataset.user;
            
            // Check if section is available for current user
            if (userType !== 'all' && userType !== currentUserType && currentUser) {
                return;
            }
            
            showSection(section);
        });
    });
    
    // Search and filters
    document.getElementById('searchBtn')?.addEventListener('click', performSearch);
    document.getElementById('searchInput')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });
    
    // Filter changes
    ['categoryFilter', 'workModelFilter', 'hoursFilter', 'payFilter'].forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('change', performSearch);
        }
    });
    
    // Job posting form
    document.getElementById('jobPostForm')?.addEventListener('submit', handleJobPost);
    
    // Application form
    document.getElementById('applicationForm')?.addEventListener('submit', handleJobApplication);
    
    // Load more button
    document.getElementById('loadMoreBtn')?.addEventListener('click', loadMoreJobs);
    
    // Modal close handlers
    document.querySelectorAll('.close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            if (modal) closeModal(modal.id);
        });
    });
    
    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            closeModal(e.target.id);
        }
    });
}

// Authentication functions
async function handleSignUp(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    const userData = {
        email: formData.get('email'),
        password: formData.get('password'),
        displayName: formData.get('displayName'),
        userType: formData.get('userType')
    };
    
    try {
        showLoading(true);
        
        // Mock signup for development
        const mockUser = {
            uid: 'user-' + Date.now(),
            email: userData.email,
            displayName: userData.displayName,
            userType: userData.userType,
            photoURL: `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.displayName)}&background=667eea&color=fff`
        };
        
        localStorage.setItem('mockUser', JSON.stringify(mockUser));
        currentUser = mockUser;
        currentUserType = userData.userType;
        
        // Create user profile in database
        await createUserProfile(mockUser, userData.userType);
        
        showToast('Account created successfully!', 'success');
        closeModal('signUpModal');
        handleUserSignIn(mockUser);
        
    } catch (error) {
        console.error('Signup error:', error);
        showToast(error.message || 'Error creating account', 'error');
    } finally {
        showLoading(false);
    }
}

async function showSignInFlow() {
    const email = prompt('Enter your email (or use: student@test.com):') || 'student@test.com';
    const password = prompt('Enter your password:') || 'password123';
    
    try {
        showLoading(true);
        
        // Mock sign in
        const mockUser = {
            uid: 'student-demo-123',
            email: email,
            displayName: email.includes('student') ? 'Demo Student' : 'Demo Employer',
            userType: email.includes('student') ? 'student' : 'employer',
            photoURL: `https://ui-avatars.com/api/?name=Demo%20User&background=667eea&color=fff`
        };
        
        localStorage.setItem('mockUser', JSON.stringify(mockUser));
        currentUser = mockUser;
        currentUserType = mockUser.userType;
        
        showToast('Signed in successfully!', 'success');
        handleUserSignIn(mockUser);
        
    } catch (error) {
        console.error('Sign in error:', error);
        showToast('Error signing in', 'error');
    } finally {
        showLoading(false);
    }
}

async function handleSignOut() {
    try {
        localStorage.removeItem('mockUser');
        currentUser = null;
        currentUserType = null;
        handleUserSignOut();
        showToast('Signed out successfully!', 'success');
    } catch (error) {
        console.error('Sign out error:', error);
        showToast('Error signing out', 'error');
    }
}

function handleUserSignIn(user) {
    currentUser = user;
    currentUserType = user.userType;
    updateAuthUI();
    showDashboard();
    loadUserSpecificData();
}

function handleUserSignOut() {
    currentUser = null;
    currentUserType = null;
    updateAuthUI();
    showLandingPage();
}

function updateAuthUI() {
    const authSection = document.getElementById('authSection');
    const userSection = document.getElementById('userSection');
    
    if (currentUser) {
        authSection.style.display = 'none';
        userSection.style.display = 'flex';
        
        document.getElementById('userPhoto').src = currentUser.photoURL;
        document.getElementById('userName').textContent = currentUser.displayName;
        document.getElementById('userType').textContent = currentUserType;
        
        updateNavigation();
    } else {
        authSection.style.display = 'flex';
        userSection.style.display = 'none';
    }
}

function updateNavigation() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
        const userType = btn.dataset.user;
        
        if (userType === 'all' || userType === currentUserType) {
            btn.style.display = 'flex';
        } else {
            btn.style.display = 'none';
        }
    });
}

// Navigation functions
function showSection(sectionName) {
    // Update navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.section === sectionName) {
            btn.classList.add('active');
        }
    });
    
    // Show section
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    // Load section-specific data
    loadSectionData(sectionName);
}

function showDashboard() {
    document.getElementById('landingPage').style.display = 'none';
    document.getElementById('dashboard').style.display = 'block';
}

function showLandingPage() {
    document.getElementById('landingPage').style.display = 'block';
    document.getElementById('dashboard').style.display = 'none';
}

// Data loading functions
async function loadInitialData() {
    try {
        console.log('📊 Loading initial data...');
        showLoading(true);
        
        // Load categories
        categories = await getCategories();
        displayCategories(categories);
        console.log('✅ Categories loaded:', categories.length);
        
        // Load initial jobs
        const jobsData = await getJobs({ page: 1, limit: 12 });
        currentJobs = jobsData.jobs || [];
        totalJobs = jobsData.total || 0;
        displayJobs(currentJobs);
        updateLoadMoreButton();
        
        console.log('✅ Jobs loaded:', currentJobs.length);
        
        // Load platform stats
        await loadPlatformStats();
        
    } catch (error) {
        console.error('❌ Error loading initial data:', error);
        showToast('Error loading data. Using demo mode.', 'warning');
        loadDemoData();
    } finally {
        showLoading(false);
    }
}

async function loadDemoData() {
    console.log('📱 Loading demo data...');
    
    categories = [
        { name: 'Software/Web Development', icon: 'fas fa-code', jobCount: 3 },
        { name: 'UI/UX Design', icon: 'fas fa-paint-brush', jobCount: 2 },
        { name: 'Data Science/Analytics', icon: 'fas fa-chart-bar', jobCount: 1 },
        { name: 'Cybersecurity', icon: 'fas fa-shield-alt', jobCount: 1 }
    ];
    
    displayCategories(categories);
    
    currentJobs = [
        {
            _id: 'demo-1',
            title: 'Frontend Developer - React.js (Perfect for Beginners)',
            description: 'Join our team to build modern web interfaces! Based on our survey, 55.6% of students need income support, and 44.4% prefer flexible hours. This position offers exactly that.',
            category: 'Software/Web Development',
            companyName: 'TechStartup Inc.',
            companyType: 'startup',
            workModel: 'hybrid',
            duration: { estimatedHours: '5-10 hours/week' },
            compensation: { type: 'hourly', amount: 18 },
            requirements: { skills: ['React.js', 'JavaScript', 'HTML/CSS'] },
            benefits: ['Flexible scheduling', 'High hourly wage', 'Skill development'],
            status: 'open',
            applicationsCount: 5,
            viewsCount: 45,
            tags: ['student-friendly', 'flexible', 'high-pay']
        },
        {
            _id: 'demo-2',
            title: 'UI/UX Design Assistant - Remote Friendly',
            description: 'Perfect for students who want to build their design portfolio while earning! Complete remote flexibility with opportunities for growth.',
            category: 'UI/UX Design',
            companyName: 'Design Studio Pro',
            companyType: 'alumni',
            workModel: 'remote',
            duration: { estimatedHours: 'Less than 5 hours/week' },
            compensation: { type: 'project-based', amount: 200 },
            requirements: { skills: ['Figma', 'Adobe XD', 'User Research'] },
            benefits: ['Complete flexibility', 'Portfolio building', 'Remote work'],
            status: 'open',
            applicationsCount: 3,
            viewsCount: 32,
            tags: ['remote', 'flexible', 'portfolio']
        }
    ];
    
    displayJobs(currentJobs);
    totalJobs = currentJobs.length;
    updateLoadMoreButton();
}

async function loadSectionData(sectionName) {
    console.log('📂 Loading section data for:', sectionName);
    
    switch (sectionName) {
        case 'browse':
            if (currentJobs.length === 0) {
                await loadInitialData();
            }
            break;
        case 'my-applications':
            if (currentUserType === 'student') {
                await loadMyApplications();
            }
            break;
        case 'my-jobs':
            if (currentUserType === 'employer') {
                await loadMyJobs();
            }
            break;
        case 'profile':
            await loadProfile();
            break;
        case 'messages':
            await loadMessages();
            break;
    }
}

async function loadUserSpecificData() {
    if (!currentUser) return;
    
    try {
        console.log('👤 Loading user-specific data...');
        // Load user profile and related data based on type
        if (currentUserType === 'student') {
            // Load applications, saved jobs, etc.
        } else if (currentUserType === 'employer') {
            // Load posted jobs, applications received, etc.
        }
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

async function loadPlatformStats() {
    try {
        const stats = await getStats();
        console.log('📈 Platform stats loaded:', stats);
        // Update landing page stats if needed
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Search and filter functions
async function performSearch() {
    const searchTerm = document.getElementById('searchInput')?.value || '';
    const categoryFilter = document.getElementById('categoryFilter')?.value || '';
    const workModelFilter = document.getElementById('workModelFilter')?.value || '';
    const hoursFilter = document.getElementById('hoursFilter')?.value || '';
    const payFilter = document.getElementById('payFilter')?.value || '';
    
    try {
        showLoading(true);
        console.log('🔍 Performing search with filters...');
        
        const filters = {
            search: searchTerm,
            category: categoryFilter,
            workModel: workModelFilter,
            hours: hoursFilter,
            pay: payFilter,
            page: 1,
            limit: 12
        };
        
        const results = await getJobs(filters);
        currentJobs = results.jobs || [];
        totalJobs = results.total || 0;
        currentPage = 1;
        
        displayJobs(currentJobs);
        updateLoadMoreButton();
        
        console.log('✅ Search results:', currentJobs.length, 'jobs found');
        
    } catch (error) {
        console.error('❌ Error searching jobs:', error);
        showToast('Search failed. Please try again.', 'error');
        
        // Fallback to local filtering for demo data
        if (currentJobs.length > 0) {
            const filtered = currentJobs.filter(job => {
                const matchesSearch = !searchTerm || 
                    job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    job.description.toLowerCase().includes(searchTerm.toLowerCase());
                const matchesCategory = !categoryFilter || job.category === categoryFilter;
                const matchesWorkModel = !workModelFilter || job.workModel === workModelFilter;
                
                return matchesSearch && matchesCategory && matchesWorkModel;
            });
            
            displayJobs(filtered);
        }
        
    } finally {
        showLoading(false);
    }
}

async function loadMoreJobs() {
    if (isLoading) return;
    
    try {
        isLoading = true;
        showLoading(true);
        currentPage++;
        
        const filters = {
            page: currentPage,
            limit: 12
        };
        
        const results = await getJobs(filters);
        const newJobs = results.jobs || [];
        
        currentJobs = [...currentJobs, ...newJobs];
        displayJobs(currentJobs);
        updateLoadMoreButton();
        
    } catch (error) {
        console.error('Error loading more jobs:', error);
        currentPage--; // Revert page increment
        showToast('Error loading more jobs', 'error');
    } finally {
        isLoading = false;
        showLoading(false);
    }
}

function updateLoadMoreButton() {
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    if (!loadMoreBtn) return;
    
    const hasMore = currentJobs.length < totalJobs;
    
    if (hasMore && totalJobs > 0) {
        loadMoreBtn.style.display = 'block';
        loadMoreBtn.textContent = `Load More Jobs (${currentJobs.length} of ${totalJobs})`;
    } else {
        loadMoreBtn.style.display = 'none';
    }
}

// Display functions
function displayCategories(categories) {
    const container = document.getElementById('categoriesGrid');
    if (!container) return;
    
    container.innerHTML = '';
    
    categories.forEach(category => {
        const categoryCard = document.createElement('div');
        categoryCard.className = 'category-card';
        categoryCard.dataset.category = category.name;
        categoryCard.onclick = () => filterByCategory(category.name);
        
        categoryCard.innerHTML = `
            <i class="${category.icon}"></i>
            <h3>${category.name}</h3>
            <p>${category.jobCount || 0} opportunities</p>
        `;
        
        container.appendChild(categoryCard);
    });
    
    console.log('✅ Categories displayed:', categories.length);
}

function displayJobs(jobs) {
    const container = document.getElementById('jobsGrid');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (!jobs || jobs.length === 0) {
        container.innerHTML = `
            <div class="no-results" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                <i class="fas fa-search" style="font-size: 3rem; color: #64748b; margin-bottom: 1rem;"></i>
                <h3 style="color: #2d3748; margin-bottom: 1rem;">No jobs found</h3>
                <p style="color: #64748b;">Try adjusting your search criteria or check back later for new opportunities.</p>
                <button class="btn btn-primary" onclick="loadInitialData()" style="margin-top: 1rem;">Refresh Jobs</button>
            </div>
        `;
        return;
    }
    
    jobs.forEach(job => {
        const jobCard = createJobCard(job);
        container.appendChild(jobCard);
    });
    
    console.log('✅ Jobs displayed:', jobs.length);
}

function createJobCard(job) {
    const card = document.createElement('div');
    card.className = 'job-card';
    card.onclick = () => showJobDetails(job._id);
    
    const skills = job.requirements?.skills || [];
    const skillTags = skills.slice(0, 3).map(skill => 
        `<span class="skill-tag">${skill}</span>`
    ).join('');
    
    const benefits = job.benefits || [];
    const benefitTags = benefits.slice(0, 2).map(benefit => 
        `<span class="skill-tag" style="background: #e6fffa; color: #234e52;">${benefit}</span>`
    ).join('');
    
    // Determine work model icon
    let workModelIcon = 'fas fa-map-marker-alt';
    if (job.workModel === 'remote') workModelIcon = 'fas fa-home';
    else if (job.workModel === 'hybrid') workModelIcon = 'fas fa-laptop-house';
    
    card.innerHTML = `
        <div class="job-header">
            <div style="flex: 1;">
                <div class="job-title">${job.title}</div>
                <div class="job-company">${job.companyName}</div>
            </div>
            <div class="job-type ${job.companyType}">${job.companyType?.replace('-', ' ') || 'Company'}</div>
        </div>
        
        <div class="job-description">${job.description}</div>
        
        <div class="job-meta">
            <div class="job-meta-item">
                <i class="fas fa-clock"></i>
                <span>${job.duration?.estimatedHours || 'Flexible'}</span>
            </div>
            <div class="job-meta-item">
                <i class="${workModelIcon}"></i>
                <span style="text-transform: capitalize;">${job.workModel || 'Various'}</span>
            </div>
            <div class="job-pay">
                ${job.compensation?.type === 'project-based' ? '$' + job.compensation.amount + '/project' :
                  '$' + (job.compensation?.amount || 0) + '/hr'}
            </div>
        </div>
        
        <div class="job-skills">
            ${skillTags}
            ${skills.length > 3 ? `<span class="skill-tag">+${skills.length - 3} more</span>` : ''}
        </div>
        
        ${benefitTags ? `<div class="job-skills" style="margin-top: 0.5rem;">${benefitTags}</div>` : ''}
        
        <div class="job-actions">
            <button class="btn btn-outline" onclick="event.stopPropagation(); showJobDetails('${job._id}')">
                <i class="fas fa-eye"></i> View Details
            </button>
            ${currentUserType === 'student' ? 
                `<button class="btn btn-primary" onclick="event.stopPropagation(); applyToJob('${job._id}')">
                    <i class="fas fa-paper-plane"></i> Apply Now
                </button>` : ''
            }
        </div>
        
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem; font-size: 0.8rem; color: #64748b;">
            <span><i class="fas fa-users"></i> ${job.applicationsCount || 0} applications</span>
            <span><i class="fas fa-eye"></i> ${job.viewsCount || 0} views</span>
        </div>
    `;
    
    return card;
}

// Job application functions
async function applyToJob(jobId) {
    if (!currentUser) {
        showToast('Please sign in to apply for jobs', 'error');
        showSignInFlow();
        return;
    }
    
    if (currentUserType !== 'student') {
        showToast('Only students can apply for jobs', 'error');
        return;
    }
    
    // Show application modal
    openModal('applicationModal');
    
    // Store job ID for form submission
    document.getElementById('applicationForm').dataset.jobId = jobId;
}

async function handleJobApplication(e) {
    e.preventDefault();
    
    const jobId = e.target.dataset.jobId;
    const formData = new FormData(e.target);
    
    const applicationData = {
        jobId: jobId,
        studentId: currentUser.uid,
        coverLetter: formData.get('coverLetter'),
        proposedRate: formData.get('proposedRate') ? parseFloat(formData.get('proposedRate')) : null,
        availability: formData.get('availability'),
        status: 'applied'
    };
    
    try {
        showLoading(true);
        
        const savedApplication = await createApplication(applicationData);
        
        showToast('Application submitted successfully!', 'success');
        closeModal('applicationModal');
        
        // Clear form
        e.target.reset();
        
        // Refresh job data to update application count
        await loadInitialData();
        
    } catch (error) {
        console.error('Error submitting application:', error);
        showToast(error.message || 'Error submitting application', 'error');
    } finally {
        showLoading(false);
    }
}

// Job posting functions (for employers)
async function handleJobPost(e) {
    e.preventDefault();
    
    if (currentUserType !== 'employer') {
        showToast('Only employers can post jobs', 'error');
        return;
    }
    
    const formData = new FormData(e.target);
    
    const jobData = {
        title: formData.get('title'),
        description: formData.get('description'),
        category: formData.get('category'),
        workModel: formData.get('workModel'),
        duration: {
            estimatedHours: formData.get('estimatedHours')
        },
        compensation: {
            type: formData.get('compensationType'),
            amount: parseFloat(formData.get('amount'))
        },
        requirements: {
            skills: formData.get('skills').split(',').map(s => s.trim()),
            experience: formData.get('experience')
        },
        benefits: formData.get('benefits') ? formData.get('benefits').split(',').map(b => b.trim()) : [],
        employerId: currentUser.uid,
        companyName: currentUser.companyName || 'Your Company',
        status: 'open'
    };
    
    try {
        showLoading(true);
        
        const savedJob = await createJob(jobData);
        
        showToast('Job posted successfully!', 'success');
        clearJobForm();
        
        // Refresh jobs list
        await loadInitialData();
        
        // Switch to browse view to see the new job
        showSection('browse');
        
    } catch (error) {
        console.error('Error posting job:', error);
        showToast(error.message || 'Error posting job', 'error');
    } finally {
        showLoading(false);
    }
}

// API functions
async function getCategories() {
    try {
        console.log('📊 Fetching categories from API...');
        const response = await fetch(`${API_BASE_URL}/categories`);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('❌ API Error (categories):', error);
        throw error;
    }
}

async function getJobs(filters = {}) {
    try {
        console.log('📊 Fetching jobs from API with filters:', filters);
        
        // Clean up empty filters
        const cleanFilters = Object.entries(filters)
            .filter(([key, value]) => value !== '' && value !== null && value !== undefined)
            .reduce((obj, [key, value]) => ({ ...obj, [key]: value }), {});
        
        const params = new URLSearchParams(cleanFilters);
        const url = `${API_BASE_URL}/jobs${params.toString() ? '?' + params.toString() : ''}`;
        
        console.log('🔗 API URL:', url);
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log('✅ Jobs API response:', data);
        
        return {
            jobs: data.jobs || data, // Handle both {jobs: []} and [] responses
            total: data.total || data.length || 0,
            page: data.page || 1,
            hasMore: data.hasMore || false
        };
    } catch (error) {
        console.error('❌ API Error (jobs):', error);
        throw error;
    }
}

async function getStats() {
    try {
        const response = await fetch(`${API_BASE_URL}/stats`);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('❌ API Error (stats):', error);
        throw error;
    }
}

async function createJob(jobData) {
    try {
        const response = await fetch(`${API_BASE_URL}/jobs`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${getCurrentUserToken()}`
            },
            body: JSON.stringify(jobData)
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create job posting');
        }
        
        return await response.json();
    } catch (error) {
        console.error('❌ API Error (create job):', error);
        throw error;
    }
}

async function createApplication(applicationData) {
    try {
        const response = await fetch(`${API_BASE_URL}/applications`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${getCurrentUserToken()}`
            },
            body: JSON.stringify(applicationData)
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to submit application');
        }
        
        return await response.json();
    } catch (error) {
        console.error('❌ API Error (create application):', error);
        throw error;
    }
}

async function createUserProfile(user, userType) {
    try {
        const profileData = {
            firebaseUid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            userType: userType
        };
        
        const response = await fetch(`${API_BASE_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(profileData)
        });
        
        if (!response.ok) {
            throw new Error('Failed to create user profile');
        }
        
        return await response.json();
    } catch (error) {
        console.error('❌ API Error (create user profile):', error);
        throw error;
    }
}

function getCurrentUserToken() {
    return 'mock-token'; // For development
}

// Utility functions
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.style.display = show ? 'flex' : 'none';
    }
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    toast.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
        <button onclick="this.parentElement.remove()" style="border: none; background: none; cursor: pointer; margin-left: 10px; color: inherit;">&times;</button>
    `;
    
    container.appendChild(toast);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (toast.parentElement) {
            toast.remove();
        }
    }, 5000);
}

// Modal functions
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

function showSignUpModal(userType) {
    const radio = document.querySelector(`input[name="userType"][value="${userType}"]`);
    if (radio) {
        radio.checked = true;
    }
    openModal('signUpModal');
}

function clearJobForm() {
    const form = document.getElementById('jobPostForm');
    if (form) {
        form.reset();
    }
}

function filterByCategory(category) {
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) {
        categoryFilter.value = category;
        performSearch();
    }
    showSection('browse');
}

function showJobDetails(jobId) {
    // Implementation for showing job details in modal
    console.log('🔍 Showing job details for:', jobId);
    
    const job = currentJobs.find(j => j._id === jobId);
    if (!job) {
        showToast('Job not found', 'error');
        return;
    }
    
    // Create job details modal content
    const jobDetailsContainer = document.getElementById('jobDetails');
    if (jobDetailsContainer) {
        jobDetailsContainer.innerHTML = createJobDetailsHTML(job);
        openModal('jobModal');
    }
}

function createJobDetailsHTML(job) {
    const skills = job.requirements?.skills || [];
    const benefits = job.benefits || [];
    
    return `
        <div class="job-details">
            <div class="job-header" style="border-bottom: 1px solid #e2e8f0; padding-bottom: 1rem; margin-bottom: 1.5rem;">
                <h2 style="color: #2d3748; margin-bottom: 0.5rem;">${job.title}</h2>
                <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 0.5rem;">
                    <span style="color: #667eea; font-weight: 500;">${job.companyName}</span>
                    <span class="job-type ${job.companyType}">${job.companyType?.replace('-', ' ')}</span>
                </div>
                <div style="display: flex; gap: 2rem; color: #64748b; font-size: 0.9rem;">
                    <span><i class="fas fa-clock"></i> ${job.duration?.estimatedHours || 'Flexible'}</span>
                    <span><i class="fas fa-map-marker-alt"></i> ${job.workModel}</span>
                    <span><i class="fas fa-dollar-sign"></i> $${job.compensation?.amount}/hr</span>
                </div>
            </div>
            
            <div class="job-section" style="margin-bottom: 1.5rem;">
                <h3 style="color: #2d3748; margin-bottom: 0.5rem;">Description</h3>
                <p style="color: #4a5568; line-height: 1.6;">${job.description}</p>
            </div>
            
            ${skills.length > 0 ? `
                <div class="job-section" style="margin-bottom: 1.5rem;">
                    <h3 style="color: #2d3748; margin-bottom: 0.5rem;">Required Skills</h3>
                    <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
                        ${skills.map(skill => `<span class="skill-tag">${skill}</span>`).join('')}
                    </div>
                </div>
            ` : ''}
            
            ${benefits.length > 0 ? `
                <div class="job-section" style="margin-bottom: 1.5rem;">
                    <h3 style="color: #2d3748; margin-bottom: 0.5rem;">Benefits</h3>
                    <ul style="color: #4a5568; margin-left: 1rem;">
                        ${benefits.map(benefit => `<li>${benefit}</li>`).join('')}
                    </ul>
                </div>
            ` : ''}
            
            <div class="job-actions" style="display: flex; gap: 1rem; margin-top: 2rem;">
                ${currentUserType === 'student' ? 
                    `<button class="btn btn-primary" onclick="closeModal('jobModal'); applyToJob('${job._id}')">
                        <i class="fas fa-paper-plane"></i> Apply Now
                    </button>` : ''
                }
                <button class="btn btn-outline" onclick="closeModal('jobModal')">
                    Close
                </button>
            </div>
        </div>
    `;
}

// Placeholder functions for future implementation
async function loadMyApplications() {
    console.log('📝 Loading my applications...');
    // Implementation for loading user's applications
}

async function loadMyJobs() {
    console.log('💼 Loading my jobs...');
    // Implementation for loading employer's posted jobs
}

async function loadProfile() {
    console.log('👤 Loading profile...');
    // Implementation for loading user profile
}

async function loadMessages() {
    console.log('💬 Loading messages...');
    // Implementation for loading messages
}

// Make functions globally available
window.showSignUpModal = showSignUpModal;
window.closeModal = closeModal;
window.applyToJob = applyToJob;
window.showJobDetails = showJobDetails;
window.clearJobForm = clearJobForm;
window.filterByCategory = filterByCategory;
window.loadInitialData = loadInitialData;

console.log('🎉 CampusGigs Platform Initialized Successfully!');
// ========== USER MANAGEMENT FUNCTIONS ==========

// Create user profile (already exists, but ensure it's there)
async function createUserProfile(user, userType) {
    try {
        console.log('👤 Creating user profile in MongoDB...', user.email);
        
        const profileData = {
            firebaseUid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            userType: userType,
            profile: {
                [userType]: userType === 'student' ? {
                    university: '',
                    major: '',
                    graduationYear: new Date().getFullYear() + 2,
                    skills: [],
                    preferredHours: '5-10 hours',
                    workModel: 'hybrid',
                    hourlyRate: 15
                } : {
                    companyName: '',
                    companyType: 'startup',
                    industry: '',
                    description: '',
                    verified: false
                }
            }
        };
        
        const response = await fetch(`${API_BASE_URL}/users`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(profileData)
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create user profile');
        }
        
        const result = await response.json();
        console.log('✅ User profile created in MongoDB:', result._id);
        return result;
        
    } catch (error) {
        console.error('❌ Error creating user profile:', error);
        throw error;
    }
}

// Get user profile
async function getUserProfile(uid) {
    try {
        const response = await fetch(`${API_BASE_URL}/users/${uid}`);
        
        if (!response.ok) {
            if (response.status === 404) {
                return null; // User doesn't exist
            }
            throw new Error(`Failed to fetch user profile: ${response.statusText}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('❌ Error fetching user profile:', error);
        return null;
    }
}

// Update user profile
async function updateUserProfile(uid, updateData) {
    try {
        const response = await fetch(`${API_BASE_URL}/users/${uid}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updateData)
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update user profile');
        }
        
        const result = await response.json();
        console.log('✅ User profile updated');
        return result;
    } catch (error) {
        console.error('❌ Error updating user profile:', error);
        throw error;
    }
}

// Delete user account
async function deleteUserAccount(uid) {
    try {
        const response = await fetch(`${API_BASE_URL}/users/${uid}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete user account');
        }
        
        const result = await response.json();
        console.log('✅ User account deactivated');
        return result;
    } catch (error) {
        console.error('❌ Error deleting user account:', error);
        throw error;
    }
}

// ========== PROFILE MANAGEMENT ==========

async function loadProfile() {
    if (!currentUser) {
        document.getElementById('profileContent').innerHTML = '<p>Please sign in to view your profile.</p>';
        return;
    }

    try {
        showLoading(true);
        const profile = await getUserProfile(currentUser.uid);
        
        if (profile) {
            populateProfileForm(profile);
        } else {
            // Create profile if doesn't exist
            await createUserProfile(currentUser, currentUserType);
            const newProfile = await getUserProfile(currentUser.uid);
            populateProfileForm(newProfile);
        }
        
        // Setup profile form events
        setupProfileEvents();
        
    } catch (error) {
        console.error('Error loading profile:', error);
        showToast('Error loading profile', 'error');
    } finally {
        showLoading(false);
    }
}

function populateProfileForm(profile) {
    document.getElementById('profileDisplayName').value = profile.displayName || '';
    document.getElementById('profileEmail').value = profile.email || '';
    
    if (profile.userType === 'student') {
        document.getElementById('studentProfileFields').style.display = 'block';
        document.getElementById('employerProfileFields').style.display = 'none';
        
        const studentProfile = profile.profile?.student || {};
        document.getElementById('university').value = studentProfile.university || '';
        document.getElementById('major').value = studentProfile.major || '';
        document.getElementById('graduationYear').value = studentProfile.graduationYear || '';
        document.getElementById('hourlyRate').value = studentProfile.hourlyRate || '';
        document.getElementById('skills').value = (studentProfile.skills || []).join(', ');
    } else {
        document.getElementById('studentProfileFields').style.display = 'none';
        document.getElementById('employerProfileFields').style.display = 'block';
        
        const employerProfile = profile.profile?.employer || {};
        document.getElementById('companyName').value = employerProfile.companyName || '';
        document.getElementById('industry').value = employerProfile.industry || '';
        document.getElementById('companyDescription').value = employerProfile.description || '';
    }
}

function setupProfileEvents() {
    // Profile form submission
    document.getElementById('profileForm').onsubmit = async (e) => {
        e.preventDefault();
        await saveProfile();
    };
    
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.onclick = () => switchProfileTab(btn.dataset.tab);
    });
}

async function saveProfile() {
    if (!currentUser) return;
    
    try {
        showLoading(true);
        
        const formData = new FormData(document.getElementById('profileForm'));
        const updateData = {
            displayName: formData.get('displayName'),
            profile: {}
        };
        
        if (currentUserType === 'student') {
            updateData.profile.student = {
                university: formData.get('university'),
                major: formData.get('major'),
                graduationYear: parseInt(formData.get('graduationYear')) || null,
                hourlyRate: parseInt(formData.get('hourlyRate')) || null,
                skills: formData.get('skills').split(',').map(s => s.trim()).filter(s => s)
            };
        } else {
            updateData.profile.employer = {
                companyName: formData.get('companyName'),
                industry: formData.get('industry'),
                description: formData.get('companyDescription')
            };
        }
        
        await updateUserProfile(currentUser.uid, updateData);
        showToast('Profile updated successfully!', 'success');
        
    } catch (error) {
        console.error('Error saving profile:', error);
        showToast('Error saving profile', 'error');
    } finally {
        showLoading(false);
    }
}

function switchProfileTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(tabName).classList.add('active');
}

async function confirmDeleteAccount() {
    if (!currentUser) return;
    
    const confirmed = confirm('Are you sure you want to delete your account? This action cannot be undone.');
    if (!confirmed) return;
    
    const doubleConfirm = prompt('Type "DELETE" to confirm account deletion:');
    if (doubleConfirm !== 'DELETE') return;
    
    try {
        showLoading(true);
        await deleteUserAccount(currentUser.uid);
        
        showToast('Account deleted successfully', 'success');
        await handleSignOut();
        
    } catch (error) {
        console.error('Error deleting account:', error);
        showToast('Error deleting account', 'error');
    } finally {
        showLoading(false);
    }
}
